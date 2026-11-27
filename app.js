// Claves de localStorage
const CLAVE_CSVS = 'tacos_csvs'; // lista de CSV: [{ nombre, fecha, contenido }]
const CLAVE_TEMA = 'tacos_tema';

// ---------- Guardado de la lista de CSV ----------
function leerCSVs() {
  // Si hay un CSV de la versión anterior (uno solo), lo pasamos a la lista
  const antiguo = localStorage.getItem('tacos_csv');
  if (antiguo) {
    guardarCSVs([{ nombre: 'CSV anterior', fecha: '', contenido: antiguo }]);
    localStorage.removeItem('tacos_csv');
  }
  try { return JSON.parse(localStorage.getItem(CLAVE_CSVS)) || []; }
  catch { return []; }
}

function guardarCSVs(lista) {
  try { localStorage.setItem(CLAVE_CSVS, JSON.stringify(lista)); return true; }
  catch { alert('No caben más datos en el navegador (límite ~5 MB).'); return false; }
}

// ---------- Tema claro / oscuro ----------
const btnTema = document.getElementById('btnTema');

function aplicarTema(tema) {
  document.body.classList.toggle('oscuro', tema === 'oscuro');
  btnTema.textContent = tema === 'oscuro' ? 'Modo claro' : 'Modo oscuro';
}

btnTema.addEventListener('click', () => {
  const nuevo = document.body.classList.contains('oscuro') ? 'claro' : 'oscuro';
  localStorage.setItem(CLAVE_TEMA, nuevo);
  aplicarTema(nuevo);
});

// ---------- Parser de CSV ----------
// Recorre carácter a carácter. Soporta comillas, comas y saltos de línea dentro de comillas
// y comillas escapadas ("").
function parsearCSV(texto) {
  texto = texto.replace(/^﻿/, ''); // quitar BOM
  const filas = [];
  let fila = [];
  let campo = '';
  let enComillas = false;

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (enComillas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; } // comilla escapada
      else if (c === '"') enComillas = false;
      else campo += c;
    } else if (c === '"') {
      enComillas = true;
    } else if (c === ',') {
      fila.push(campo); campo = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++; // \r\n cuenta como un salto
      fila.push(campo); filas.push(fila);
      fila = []; campo = '';
    } else {
      campo += c;
    }
  }
  // Última fila si el archivo no termina en salto de línea
  if (campo !== '' || fila.length) { fila.push(campo); filas.push(fila); }
  return filas;
}

// ---------- Utilidades de texto ----------
// Divide por comas que estén fuera de los delimitadores indicados (p.ej. '[' y ']').
function dividirFuera(texto, abre, cierra) {
  const partes = [];
  let nivel = 0;
  let actual = '';
  for (const c of texto) {
    if (c === abre) nivel++;
    if (c === cierra) nivel--;
    if (c === ',' && nivel === 0) { partes.push(actual); actual = ''; }
    else actual += c;
  }
  partes.push(actual);
  return partes.map(p => p.trim()).filter(p => p);
}

// Separa "2 French Taco L" en { cantidad: 2, nombre: "French Taco L" }.
// Si no hay número delante, la cantidad es 1.
function separarCantidad(texto) {
  const m = texto.match(/^(\d+)\s+(.+)$/);
  return m ? { cantidad: Number(m[1]), nombre: m[2].trim() } : { cantidad: 1, nombre: texto };
}

// Suma una cantidad a un contador { nombre: total }
function sumar(contador, nombre, cantidad) {
  contador[nombre] = (contador[nombre] || 0) + cantidad;
}

// ---------- Cálculo de rankings ----------
// Comprueba que el CSV tiene las columnas necesarias
function esValido(textoCSV) {
  const cabecera = (parsearCSV(textoCSV)[0] || []).map(h => h.trim());
  return cabecera.includes('Estado del pedido') && cabecera.includes('Productos del pedido');
}

// Suma los pedidos de un CSV a los contadores que se le pasan
function sumarCSV(textoCSV, productos, ingredientes) {
  const filas = parsearCSV(textoCSV);
  const cabecera = filas[0].map(h => h.trim());
  const iEstado = cabecera.indexOf('Estado del pedido');
  const iProductos = cabecera.indexOf('Productos del pedido');

  for (const fila of filas.slice(1)) {
    if ((fila[iEstado] || '').trim() !== 'Entregado') continue; // solo entregados

    // Productos separados por comas fuera de corchetes
    for (const item of dividirFuera(fila[iProductos] || '', '[', ']')) {
      const inicioCorchete = item.indexOf('[');
      const cabezaProducto = inicioCorchete >= 0 ? item.slice(0, inicioCorchete).trim() : item;
      const { cantidad, nombre } = separarCantidad(cabezaProducto);
      sumar(productos, nombre, cantidad);

      // Ingredientes: lo que va entre corchetes, separado por comas fuera de paréntesis
      if (inicioCorchete >= 0) {
        const interior = item.slice(inicioCorchete + 1, item.lastIndexOf(']'));
        for (const ing of dividirFuera(interior, '(', ')')) {
          const r = separarCantidad(ing);
          sumar(ingredientes, r.nombre, r.cantidad);
        }
      }
    }
  }
}

// ---------- Pintar tablas ----------
const tablaProductos = document.getElementById('tablaProductos');
const tablaIngredientes = document.getElementById('tablaIngredientes');

function pintarTabla(tbody, contador) {
  tbody.innerHTML = '';
  Object.entries(contador)
    .sort((a, b) => b[1] - a[1]) // de mayor a menor
    .forEach(([nombre, cantidad], i) => {
      const tr = document.createElement('tr');
      // textContent para no interpretar HTML del CSV
      [i + 1, nombre, cantidad].forEach(valor => {
        const td = document.createElement('td');
        td.textContent = valor;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
}

// Rehace los rankings sumando TODOS los CSV guardados y actualiza la lista
function mostrar() {
  const lista = leerCSVs();
  const productos = {};
  const ingredientes = {};
  lista.forEach(csv => sumarCSV(csv.contenido, productos, ingredientes));
  pintarTabla(tablaProductos, productos);
  pintarTabla(tablaIngredientes, ingredientes);
  pintarLista(lista);
}

// ---------- Lista de CSV insertados ----------
const panelDatos = document.getElementById('panelDatos');
const listaCSV = document.getElementById('listaCSV');

function pintarLista(lista) {
  listaCSV.innerHTML = '';
  if (!lista.length) listaCSV.innerHTML = '<li>No hay CSV insertados.</li>';
  lista.forEach((csv, i) => {
    const li = document.createElement('li');
    const texto = document.createElement('span');
    texto.textContent = csv.nombre + (csv.fecha ? ' — ' + csv.fecha : '');
    const btn = document.createElement('button');
    btn.textContent = 'Eliminar';
    btn.addEventListener('click', () => {
      const nueva = leerCSVs();
      nueva.splice(i, 1); // quitar ese CSV
      guardarCSVs(nueva);
      mostrar(); // rehacer el ranking sin él
    });
    li.append(texto, btn);
    listaCSV.appendChild(li);
  });
}

document.getElementById('btnVer').addEventListener('click', () => {
  panelDatos.hidden = !panelDatos.hidden;
});

// ---------- Subir uno o varios CSV ----------
// Leer un archivo como texto (devuelve una promesa)
function leerArchivo(archivo) {
  return new Promise(resolver => {
    const lector = new FileReader();
    lector.onload = () => resolver(lector.result);
    lector.readAsText(archivo, 'UTF-8');
  });
}

document.getElementById('archivo').addEventListener('change', async e => {
  const lista = leerCSVs();
  for (const archivo of e.target.files) {
    const contenido = await leerArchivo(archivo);
    if (!esValido(contenido)) {
      alert(`"${archivo.name}" no tiene las columnas "Estado del pedido" y "Productos del pedido".`);
      continue;
    }
    // Se añade a la lista: sus pedidos se suman a los que ya había
    lista.push({ nombre: archivo.name, fecha: new Date().toLocaleString('es-ES'), contenido });
  }
  guardarCSVs(lista);
  e.target.value = ''; // permite volver a subir el mismo archivo
  mostrar();
});

// ---------- Borrar todos los datos ----------
document.getElementById('btnBorrar').addEventListener('click', () => {
  if (!confirm('¿Borrar todos los CSV insertados?')) return;
  localStorage.removeItem(CLAVE_CSVS);
  mostrar();
});

// ---------- Al cargar la página ----------
aplicarTema(localStorage.getItem(CLAVE_TEMA) || 'claro');
mostrar();
