#!/usr/bin/env python3
"""
Genera las partes de la web que salen de data/*.json (lo que se edita en Pages CMS):

  data/proyectos.json → js/proyectos.js         (tarjetas de la portada y terminal)
  data/portada.json   → index.html, entre las marcas <!-- datos:NOMBRE --> y <!-- /datos:NOMBRE -->

Lo ejecuta la GitHub Action .github/workflows/contenido.yml cada vez que cambia data/.
También se puede ejecutar a mano desde la raíz de la web:  python3 herramientas/generar.py
Si no cambia nada en los JSON, no cambia nada en los archivos (se puede ejecutar las veces que haga falta).
"""
import html
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def esc(texto):
    """Escapa un texto para meterlo en un atributo o como texto plano."""
    return html.escape(str(texto or ''), quote=True)


def limpiar(valor):
    """Quita los campos vacíos que deja el editor ('' o null) para que el JS no los tome por valores."""
    if isinstance(valor, dict):
        return {k: limpiar(v) for k, v in valor.items() if v not in ('', None, [], {})}
    if isinstance(valor, list):
        return [limpiar(v) for v in valor]
    return valor


# ─── js/proyectos.js ───

CABECERA_PROYECTOS = """/* ═══════════════════════════════════════════════
   NO EDITAR A MANO: este archivo se genera desde data/proyectos.json
   (herramientas/generar.py). Para cambiar los proyectos, usa Pages CMS
   o edita data/proyectos.json.

   id          identificador único (sin espacios)
   nombre      título de la tarjeta
   tipo        línea pequeña de arriba
   etapa       etiqueta de la esquina
   categorias  para los filtros: moviles · psp · juegos · graficos · redes
   color       acc (menta) · vio (violeta) · amb (ámbar) · ros (rosa)
   icono       icono de Tabler (https://tabler.io/icons) si no hay visual
   visual      opcional: { sprite, frames, ancho, alto, ms } o { imagen, girar }
   resumen     texto corto de la tarjeta
   etiquetas   tecnologías
   pagina      ruta de su página (si no tiene, la tarjeta lleva al repositorio)
   repo        repositorio del proyecto en GitHub
   ═══════════════════════════════════════════════ */
"""


def generar_proyectos():
    proyectos = limpiar(json.loads((RAIZ / 'data/proyectos.json').read_text(encoding='utf-8')))
    for p in proyectos:
        for campo in ('id', 'nombre', 'repo'):
            if not p.get(campo):
                sys.exit(f'data/proyectos.json: a un proyecto le falta «{campo}»: {p}')
        if not p.get('pagina'):
            p['pagina'] = p['repo']
        p.setdefault('categorias', [])
        p.setdefault('etiquetas', [])
        p['enDesarrollo'] = bool(p.get('enDesarrollo'))
    ids = [p['id'] for p in proyectos]
    if len(ids) != len(set(ids)):
        sys.exit('data/proyectos.json: hay dos proyectos con el mismo id')
    cuerpo = json.dumps(proyectos, ensure_ascii=False, indent=2)
    return CABECERA_PROYECTOS + '\nwindow.PROYECTOS = ' + cuerpo + ';\n'


# ─── index.html ───

def html_sobre(d):
    parrafos = d.get('sobre') or []
    trozos = []
    for i, texto in enumerate(parrafos):
        clase = ' class="lead"' if i == 0 else ''
        trozos.append(f'        <p{clase}>\n          {texto}\n        </p>')
    return '\n' + '\n'.join(trozos) + '\n      '


def html_datos(d):
    trozos = []
    for f in d.get('datos') or []:
        clase = 'fact fact-wide' if f.get('ancho') else 'fact'
        trozos.append(f'        <div class="{clase}">\n'
                      f'          <span class="fact-key">{esc(f.get("clave"))}</span>\n'
                      f'          <span class="fact-val">{f.get("valor") or ""}</span>\n'
                      f'        </div>')
    if d.get('estado'):
        trozos.append('        <div class="fact fact-wide fact-status">\n'
                      '          <span class="pulse" aria-hidden="true"></span>\n'
                      f'          <span>{esc(d["estado"])}</span>\n'
                      '        </div>')
    return '\n' + '\n'.join(trozos) + '\n      '


def html_stack(d):
    grupos = []
    for g in d.get('stack') or []:
        items = []
        for it in g.get('items') or []:
            nivel = max(0, min(100, int(it.get('nivel') or 0)))
            items.append(f'          <li style="--lvl:{nivel}%"><span class="s-name">{esc(it.get("nombre"))}</span>'
                         f'<span class="s-lvl">{esc(it.get("texto"))}</span><span class="bar"></span></li>')
        grupos.append('      <div class="stack-group reveal">\n'
                      f'        <h3><i class="ti {esc(g.get("icono") or "ti-point")}" aria-hidden="true"></i> {esc(g.get("titulo"))}</h3>\n'
                      '        <ul class="skills">\n' + '\n'.join(items) + '\n        </ul>\n'
                      '      </div>')
    return '\n' + '\n\n'.join(grupos) + '\n    '


def html_otros(d):
    trozos = []
    for c in d.get('otros') or []:
        clase = 'chip chip-learning' if c.get('aprendiendo') else 'chip'
        trozos.append(f'      <li class="{clase}"><i class="ti {esc(c.get("icono") or "ti-point")}" aria-hidden="true"></i> {esc(c.get("texto"))}</li>')
    return '\n' + '\n'.join(trozos) + '\n    '


MOMENTOS = {'pasado': 'tl-item', 'ahora': 'tl-item tl-now', 'siguiente': 'tl-item tl-next'}


def html_trayectoria(d):
    etapas = []
    for t in d.get('trayectoria') or []:
        partes = [f'          <h3>{esc(t.get("titulo"))}</h3>']
        if t.get('subtitulo'):
            partes.append(f'          <p class="tl-sub">{t["subtitulo"]}</p>')
        if t.get('texto'):
            partes.append(f'          <p>{t["texto"]}</p>')
        if t.get('asignaturas'):
            partes.append('          <ul class="modules">\n'
                          + '\n'.join(f'            <li>{esc(a)}</li>' for a in t['asignaturas'])
                          + '\n          </ul>')
        etapas.append(f'      <li class="{MOMENTOS.get(t.get("momento"), "tl-item")} reveal">\n'
                      f'        <span class="tl-date">{esc(t.get("fechas"))}</span>\n'
                      '        <div class="tl-card">\n' + '\n'.join(partes) + '\n        </div>\n'
                      '      </li>')
    return '\n' + '\n\n'.join(etapas) + '\n    '


def html_formacion(d):
    trozos = []
    for c in d.get('formacion') or []:
        donde = f' · {esc(c["donde"])}' if c.get('donde') else ''
        trozos.append(f'        <li><i class="ti {esc(c.get("icono") or "ti-certificate")}" aria-hidden="true"></i>'
                      f'<span><strong>{esc(c.get("curso"))}</strong>{donde}</span></li>')
    return '\n' + '\n'.join(trozos) + '\n      '


REGIONES = {
    'disponibilidad': lambda d: esc(d.get('disponibilidad')),
    'sobre': html_sobre,
    'datos': html_datos,
    'stack': html_stack,
    'otros': html_otros,
    'trayectoria': html_trayectoria,
    'formacion': html_formacion,
}


def generar_portada(actual):
    datos = json.loads((RAIZ / 'data/portada.json').read_text(encoding='utf-8'))
    for nombre, render in REGIONES.items():
        patron = re.compile(r'(<!-- datos:' + nombre + r' -->)(.*?)(<!-- /datos:' + nombre + r' -->)', re.S)
        if len(patron.findall(actual)) != 1:
            sys.exit(f'index.html: falta la marca <!-- datos:{nombre} --> (o está repetida)')
        contenido = render(datos)
        actual = patron.sub(lambda m: m.group(1) + contenido + m.group(3), actual)
    return actual


def escribir(ruta, texto):
    ruta = RAIZ / ruta
    if ruta.read_text(encoding='utf-8') != texto:
        ruta.write_text(texto, encoding='utf-8')
        print('actualizado', ruta.relative_to(RAIZ))


if __name__ == '__main__':
    escribir('js/proyectos.js', generar_proyectos())
    escribir('index.html', generar_portada((RAIZ / 'index.html').read_text(encoding='utf-8')))
