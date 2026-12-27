// External data cleanup worker for permanent block deletions.
//
// The database already deleted the in-database data and wrote one audit row in
// data_deletion_log plus jobs in data_cleanup_jobs. This worker finishes the
// jobs that need outside services: stored files, the voice provider model and
// the login ban. Each job is retried a small number of times. When all jobs of
// a deletion are done, the log row becomes 'completed'. If a job still fails
// after the last attempt, the log row becomes 'failed' for review.

const MAX_ATTEMPTS = 5;
// About 100 years. The permanent block is final, so the login stays banned.
const BAN_DURATION = '876000h';
const DEFAULT_INTERVAL_MS = 60 * 1000;
const JOB_BATCH = 25;

function errorText(err) {
  return String((err && err.message) || err || 'UNKNOWN').slice(0, 500);
}

async function refreshLogStatus(supabaseAdmin, logId) {
  const { data: jobs, error } = await supabaseAdmin
    .from('data_cleanup_jobs')
    .select('status, attempts')
    .eq('deletion_log_id', logId);
  if (error) throw error;

  const rows = jobs || [];
  const terminalFailure = rows.some(
    (job) => job.status === 'failed' && (job.attempts || 0) >= MAX_ATTEMPTS
  );
  const allDone = rows.length > 0 && rows.every((job) => job.status === 'done');

  if (terminalFailure) {
    const { error: upErr } = await supabaseAdmin
      .from('data_deletion_log')
      .update({ status: 'failed' })
      .eq('id', logId);
    if (upErr) throw upErr;
  } else if (allDone) {
    const { error: upErr } = await supabaseAdmin
      .from('data_deletion_log')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', logId);
    if (upErr) throw upErr;
  }
}

// Run one pass over pending or failed jobs. Returns a small summary.
async function runDataCleanupPass({
  supabaseAdmin,
  removeProviderVoice,
  limit = JOB_BATCH,
  log = console,
}) {
  const summary = { processed: 0, done: 0, failed: 0 };
  if (!supabaseAdmin) return summary;

  const { data: jobs, error } = await supabaseAdmin
    .from('data_cleanup_jobs')
    .select('id, deletion_log_id, user_id, job_type, bucket, object_path, provider_voice_id, attempts')
    .in('status', ['pending', 'failed'])
    .lt('attempts', MAX_ATTEMPTS)
    .order('created_at', { ascending: true })
    .limit(limit);
  if (error) throw error;

  const touchedLogs = new Set();

  for (const job of jobs || []) {
    touchedLogs.add(job.deletion_log_id);
    summary.processed += 1;
    const attempts = (job.attempts || 0) + 1;
    let jobError = null;

    try {
      if (job.job_type === 'storage_object') {
        if (!job.bucket || !job.object_path) throw new Error('STORAGE_FIELDS_MISSING');
        const { error: removeErr } = await supabaseAdmin.storage
          .from(job.bucket)
          .remove([job.object_path]);
        if (removeErr) throw removeErr;
      } else if (job.job_type === 'provider_voice') {
        if (!job.provider_voice_id) throw new Error('PROVIDER_VOICE_ID_MISSING');
        if (typeof removeProviderVoice !== 'function') {
          throw new Error('PROVIDER_DELETE_NOT_CONFIGURED');
        }
        await removeProviderVoice(job.provider_voice_id);
      } else if (job.job_type === 'auth_ban') {
        const { error: banErr } = await supabaseAdmin.auth.admin.updateUserById(
          job.user_id,
          { ban_duration: BAN_DURATION }
        );
        if (banErr) throw banErr;
      } else {
        throw new Error('UNKNOWN_JOB_TYPE');
      }
    } catch (err) {
      jobError = err;
    }

    const now = new Date().toISOString();
    if (jobError) {
      summary.failed += 1;
      const { error: upErr } = await supabaseAdmin
        .from('data_cleanup_jobs')
        .update({
          status: 'failed',
          attempts,
          last_error: errorText(jobError),
          updated_at: now,
        })
        .eq('id', job.id);
      if (upErr) log.warn('[cleanup] job update failed:', errorText(upErr));
    } else {
      summary.done += 1;
      const { error: upErr } = await supabaseAdmin
        .from('data_cleanup_jobs')
        .update({
          status: 'done',
          attempts,
          last_error: null,
          completed_at: now,
          updated_at: now,
        })
        .eq('id', job.id);
      if (upErr) log.warn('[cleanup] job update failed:', errorText(upErr));
    }
  }

  for (const logId of touchedLogs) {
    try {
      await refreshLogStatus(supabaseAdmin, logId);
    } catch (err) {
      log.warn('[cleanup] log status update failed:', errorText(err));
    }
  }

  return summary;
}

function startCleanupWorker({
  supabaseAdmin,
  removeProviderVoice,
  intervalMs = DEFAULT_INTERVAL_MS,
  log = console,
}) {
  if (!supabaseAdmin) {
    log.log('   Data cleanup worker is off (Supabase service role is not set).');
    return null;
  }

  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const result = await runDataCleanupPass({ supabaseAdmin, removeProviderVoice, log });
      if (result.processed > 0) {
        log.log(
          `[cleanup] processed ${result.processed} jobs: ${result.done} done, ${result.failed} failed`
        );
      }
    } catch (err) {
      log.warn('[cleanup] pass failed:', errorText(err));
    } finally {
      running = false;
    }
  };

  tick();
  const timer = setInterval(tick, intervalMs);
  if (typeof timer.unref === 'function') timer.unref();
  return timer;
}

module.exports = {
  runDataCleanupPass,
  startCleanupWorker,
  refreshLogStatus,
  MAX_ATTEMPTS,
  BAN_DURATION,
  DEFAULT_INTERVAL_MS,
};
