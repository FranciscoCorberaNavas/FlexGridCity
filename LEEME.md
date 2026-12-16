# FlexGrid City en GitHub Pages + Firebase

El montaje es el mismo que el de Shell City (ver *Instrucciones_montaje_ShellCity.pdf*). Solo cambian los nombres y las reglas.

## Dos páginas

| Archivo | Quién la usa | Dirección una vez publicada |
|---|---|---|
| `index.html` | Equipos: el reto | `https://TU-USUARIO.github.io/flexgridcity/` |
| `pantalla.html` | Profesor: proyector | `https://TU-USUARIO.github.io/flexgridcity/pantalla.html` |

## Cómo funciona

1. El profesor abre `pantalla.html` y entra con Google.
2. Cada equipo abre `index.html`, escribe el nombre del equipo y pulsa **Registrarse**; se abre una ventana para **elegir uno de los 8 avatares** y confirmarlo. Cuando la pantalla lo registra se activa **Iniciar reto**.
3. Todas las misiones están abiertas. Una misión se falla al llegar a 6 fallos (las pistas cuentan); se puede reintentar.
4. La clasificación, con los avatares, se actualiza en directo en la pantalla.
5. **Finalizar reto** muestra la nota de 0 a 10 de cada equipo (copiar o descargar en CSV). **Nuevo reto** lo deja todo a cero.

## Mecánicas para enganchar

- **Rachas**: cada prueba acertada sin fallos ni pistas suma a la racha. Con 5 seguidas el dinero de la misión se multiplica por 1,5 y con 10, por 2. Un fallo o una pista la ponen a cero.
- **Logros**: 13 medallas (primera misión, misión impecable, rachas de 5/10/20, distrito completo, golpe final, misión secreta, remontada…). Cada una suma dinero al botín y aparece junto al equipo en la pantalla del aula.
- **Tienda**: con el dinero se compran pistas gratis, comodines que perdonan un fallo y marcos de neón para el avatar. Gastar no baja el puesto en la clasificación ni la nota.
- **Misiones secretas**: una por distrito. Se abren al conseguir 3 estrellas en todas las misiones del distrito. Dan dinero extra pero **no cuentan para la nota**.
- **Pantalla del aula**: avisos de adelantamiento («X adelanta a Y»), logros en directo, medallas, mejor racha y marco de cada equipo.

La **nota** (0 a 10) se sigue calculando solo con las 31 misiones normales. Las reglas de Firebase no cambian.

## Firebase: se reutiliza el mismo proyecto que Shell City

`firebase-config.js` ya lleva los datos de tu proyecto de Shell City. Para que los dos juegos no se mezclen, FlexGrid City guarda sus datos en colecciones con el prefijo `fg_` (opción `collectionPrefix: "fg_"`).

**Paso obligatorio:** en la consola de Firebase, *Firestore Database → Reglas*, sustituye las reglas por el contenido de `firestore.rules` de esta carpeta y pulsa **Publicar**. Estas reglas sirven a la vez para Shell City y para FlexGrid City, así que Shell City sigue funcionando.

Si prefieres un proyecto de Firebase nuevo, cambia los datos de `firebase-config.js` como en la guía de Shell City.

## Archivos (súbelos todos al repositorio)

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Página de los equipos |
| `pantalla.html` | Pantalla del aula |
| `firebase-config.js` | Datos de tu proyecto de Firebase y tu correo |
| `firebase-adapter.js` | Conecta el juego con Firebase. No hace falta tocarlo |
| `firestore.rules` | Reglas de seguridad combinadas (Shell City + FlexGrid City) |
| `portada.png`, `distritos-1…5.webp`, `avatares/` | Imágenes |
| `musica.weba` | Música de la pantalla del aula (tecla M para silenciar) |

Sin `firebase-config.js` rellenado, `index.html` funciona como juego individual.
