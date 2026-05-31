import { GoogleSignin } from '@react-native-google-signin/google-signin';

GoogleSignin.configure({
  webClientId:
   '344417589838-fsqududr6qdmrfcl56c8goqvc8mnttel.apps.googleusercontent.com',
  offlineAccess: true,
});

export default GoogleSignin;