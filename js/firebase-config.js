/* Configuração do Firebase (contas e banco de dados dos cursos).
   Estes dados são públicos por natureza: a proteção está nas regras do Firestore. */
export const firebaseConfig = {
  apiKey: "AIzaSyADEn6nCwYHhjPsaScCe95YgdDjNDZfrUA",
  authDomain: "portadores-cg.firebaseapp.com",
  projectId: "portadores-cg",
  storageBucket: "portadores-cg.firebasestorage.app",
  messagingSenderId: "763335089195",
  appId: "1:763335089195:web:5c3eb8c7dd96ac0f055e6e"
};

/* E-mails com acesso ao painel de administração (precisam ter o e-mail confirmado). */
export const ADMINS = ['ministerioportadoresdaluz@gmail.com'];
