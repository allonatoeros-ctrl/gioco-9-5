// Le "scene" a tutto schermo, nello stesso stile del lancio della moneta:
// velo scuro, un oggetto che si muove al centro, una scritta sopra e l'esito sotto.
// Servono a far capire cosa sta succedendo quando esce una carta speciale:
// Cambio Tetta, Giocoliere, carte messe da parte (riserva), +1/+2/Stop e Spione.
//
// Qui non c'è nessuna regola: la schermata legge il registro del motore e
// chiama la scena giusta con quello che è successo.

import type { Carta } from '../engine';
import { nomeCarta } from '../engine';
import { illustrazione } from '../ui/illustrazioni';
import './scene.css';

export interface Scena {
  velo: HTMLElement;
  /** Dopo quanto la scena comincia a sparire (ms). */
  durata: number;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, classe?: string, testo?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}

/** Una carta disegnata come sul tavolo (null = coperta, col dorso). */
export function cartaScena(carta: Carta | null, classe = ''): HTMLElement {
  const c = el('div', `carta scena-carta ${classe}`.trim());
  if (!carta) {
    c.classList.add('coperta');
    c.append(el('span', 'dorso-logo', '9½'));
    return c;
  }
  const disegno = illustrazione(carta);
  if (disegno) {
    const img = el('img');
    img.src = disegno;
    img.alt = '';
    img.draggable = false;
    c.append(img);
    c.classList.add('illustrata');
  } else {
    c.classList.add('solo-speciale');
    c.append(el('span', 'valore', nomeCarta(carta)));
  }
  return c;
}

/** Una carta che gira su se stessa come la moneta: prima il dorso, poi la faccia. */
function cartaCheGira(carta: Carta | null, classe = ''): HTMLElement {
  const g = el('div', `gira3d ${classe}`.trim());
  const dentro = el('div', 'dentro');
  const dorso = el('div', 'lato dorso');
  dorso.append(cartaScena(null));
  const faccia = el('div', 'lato faccia');
  faccia.append(cartaScena(carta));
  dentro.append(dorso, faccia);
  g.append(dentro);
  return g;
}

function base(classe: string, titolo: string, sotto: string, durata: number): Scena & { scena: HTMLElement } {
  const velo = el('div', `lancio-moneta scena-speciale ${classe}`);
  velo.setAttribute('role', 'status');
  const scena = el('div', 'scena');
  velo.append(el('p', 'titolo-scena', titolo), scena, el('p', 'esito-moneta esito-scena', sotto));
  return { velo, scena, durata };
}

/** Un mazzetto di dorsi al centro della scena, che si rimescola. */
function mazzetto(): HTMLElement {
  const m = el('div', 'mazzetto');
  for (let k = 0; k < 3; k++) {
    const c = cartaScena(null);
    c.style.setProperty('--k', String(k));
    m.append(c);
  }
  return m;
}

/**
 * Cambio Tetta: la carta vecchia vola nel mazzo, il mazzo si rimescola,
 * e ne esce una nuova che gira come una moneta.
 * uscente = la carta che torna nel mazzo (null se era coperta e nessuno l'ha vista).
 */
export function scenaCambioTetta(chi: string, uscente: Carta | null, sotto: string): Scena {
  const s = base('cambio-tetta', `⇄ Cambio Tetta! · ${chi}`, sotto, 3000);
  const frecce = el('div', 'frecce-cambio', '⇄');
  const vecchia = cartaScena(uscente, 'vecchia');
  const nuova = cartaCheGira(null, 'nuova');
  s.scena.append(frecce, mazzetto(), vecchia, nuova);
  return s;
}

/**
 * Giocoliere: le carte saltano in aria girando in tondo, cadono nel mazzo,
 * il mazzo si rimescola e ne arrivano altrettante coperte.
 */
export function scenaGiocoliere(chi: string, tornano: number, arrivano: number, sotto: string): Scena {
  const s = base('giocoliere', `🤹 Giocoliere! · ${chi}`, sotto, 3400);
  const giro = el('div', 'giro');
  const n = Math.max(1, Math.min(6, tornano));
  for (let k = 0; k < n; k++) {
    const c = cartaScena(null, 'in-aria');
    c.style.setProperty('--a', `${(360 / n) * k}deg`);
    c.style.setProperty('--r', `${(360 / n) * k}deg`);
    giro.append(c);
  }
  const giocoliere = el('div', 'faccina-giocoliere', '🤹');
  const nuove = el('div', 'nuove');
  const m = Math.max(1, Math.min(6, arrivano));
  for (let k = 0; k < m; k++) {
    const c = cartaScena(null, 'data');
    c.style.setProperty('--i', String(k - (m - 1) / 2));
    c.style.setProperty('--k', String(k));
    nuove.append(c);
  }
  s.scena.append(giocoliere, giro, mazzetto(), nuove);
  return s;
}

/**
 * Carta messa da parte (Tagliatette, Spione): la carta entra girando come una moneta,
 * brilla, poi si rimpicciolisce e scivola nella tasca della riserva.
 */
export function scenaRiserva(carta: Carta, titolo: string, sotto: string): Scena {
  const s = base('riserva', titolo, sotto, 2800);
  const tasca = el('div', 'tasca');
  tasca.append(el('span', 'tasca-icona', carta.tipo === 'spione' ? '👁' : '✂'), el('span', 'tasca-scritta', 'Riserva'));
  s.scena.append(el('div', 'raggi'), cartaCheGira(carta, 'in-tasca'), tasca);
  return s;
}

/** Carta speciale che fa subito effetto (+1, +2, Stop): entra girando e pulsa. */
export function scenaSpeciale(carta: Carta, titolo: string, sotto: string, tono: 'caldo' | 'rosso' = 'caldo'): Scena {
  const s = base(`speciale ${tono}`, titolo, sotto, 2100);
  s.scena.append(el('div', 'raggi'), cartaCheGira(carta, 'pulsa'));
  return s;
}

/**
 * Spione: un occhio sbircia sotto una carta coperta.
 * Chi lo usa vede la carta girarsi (solo sul suo telefono); gli altri la vedono restare coperta.
 */
export function scenaSpione(titolo: string, vista: Carta | null, sotto: string): Scena {
  const s = base(`spione ${vista ? 'mia' : 'altrui'}`, titolo, sotto, vista ? 3000 : 2400);
  const occhio = el('div', 'occhio-spione');
  occhio.append(el('span', 'bulbo'));
  s.scena.append(cartaCheGira(vista, 'sbirciata'), occhio);
  return s;
}
