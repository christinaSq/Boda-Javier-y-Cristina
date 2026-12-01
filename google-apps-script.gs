/**
 * Guarda las respuestas del formulario de la boda en una hoja de Google Sheets.
 *
 * CÓMO CONFIGURARLO (5 minutos):
 *  1. Crea una hoja nueva en https://sheets.google.com (por ejemplo "Invitados boda").
 *  2. En la hoja: menú Extensiones > Apps Script.
 *  3. Borra lo que haya y pega TODO este archivo. Guarda.
 *  4. Botón "Implementar" > "Nueva implementación" > tipo "Aplicación web".
 *       - Ejecutar como: Yo
 *       - Quién tiene acceso: Cualquier usuario
 *     Pulsa "Implementar" y acepta los permisos.
 *  5. Copia la URL que termina en /exec y pégala en script.js, en CONFIG.urlFormulario.
 *
 * Cada respuesta añade una fila. Hay una pestaña "Respuestas" (una fila por formulario)
 * y otra "Personas" (una fila por persona, útil para el catering y los autobuses).
 */

function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const fecha = new Date();

  const respuestas = getSheet(ss, "Respuestas", [
    "Fecha", "Nombre", "Teléfono", "Asistencia", "Alergias", "Nº acompañantes",
    "Acompañantes", "Total personas", "Autobús", "Mensaje",
  ]);
  respuestas.appendRow([
    fecha,
    data.nombre,
    data.telefono,
    data.asistencia,
    data.alergias,
    data.numAcompanantes,
    (data.acompanantes || [])
      .map(function (c) { return c.nombre + " (" + c.tipo + (c.alergias ? ", alergias: " + c.alergias : "") + ")"; })
      .join("; "),
    data.totalPersonas,
    data.autobus,
    data.mensaje,
  ]);

  if (data.asistencia === "Sí") {
    const personas = getSheet(ss, "Personas", [
      "Fecha", "Nombre", "Edad", "Alergias", "Viene con", "Autobús",
    ]);
    personas.appendRow([fecha, data.nombre, "Adulto", data.alergias, "", data.autobus]);
    (data.acompanantes || []).forEach(function (c) {
      personas.appendRow([fecha, c.nombre, c.tipo, c.alergias, data.nombre, data.autobus]);
    });
  }

  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}
