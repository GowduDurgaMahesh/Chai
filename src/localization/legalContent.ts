import type { LangCode } from './LocalizationContext';

export interface LegalSection {
  heading: string;
  body: string;
}

export interface LegalDocumentContent {
  intro: string;
  sections: LegalSection[];
}

export type LegalContent = Record<LangCode, LegalDocumentContent>;
