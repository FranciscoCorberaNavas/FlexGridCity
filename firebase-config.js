// =====================================================================
//  CONFIGURACIÓN DE FIREBASE PARA FLEXGRID CITY
//  Pega aquí los datos de tu proyecto (Firebase > Configuración del
//  proyecto > Tus apps > App web > "firebaseConfig").
//  Estos datos NO son secretos: lo que protege la base de datos son las
//  reglas de firestore.rules.
//  Mientras apiKey empiece por "PEGA", el juego funciona sin conexión
//  (cada alumno juega solo y no hay pantalla del aula).
//  Se reutiliza el mismo proyecto que Shell City: FlexGrid City guarda
//  sus datos en colecciones con el prefijo "fg_", así no se mezclan.
// =====================================================================
window.FLEXGRID_FIREBASE = {
  apiKey: "AIzaSyAK7QnnwDDRR2slc9wjNzePDR6DCrU0Wl0",
  authDomain: "shellcity-sistemas.firebaseapp.com",
  projectId: "shellcity-sistemas",
  storageBucket: "shellcity-sistemas.firebasestorage.app",
  messagingSenderId: "810111256472",
  appId: "1:810111256472:web:19535a53bb7e6299188ded",

  // Tu correo de Google: solo esta cuenta verá el panel del profesor
  // (avisos, bajar manos, borrar marcador). Debe coincidir con el de
  // firestore.rules.
  // Prefijo de las colecciones de FlexGrid City en Firestore
  collectionPrefix: "fg_",

  teacherEmail: "pacorbera@gmail.com"
};
