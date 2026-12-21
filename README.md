# Brúixola de Benestar

Aplicació web progressiva (PWA), responsiva i *mobile-first*, en català, dissenyada per ajudar a cuidar el benestar quotidià a partir d'evidència científica contrastada.

**Web publicada (GitHub Pages):** https://xarxadefavors.cat/bruixola-benestar/

## Característiques principals

- **Avaluació inicial ràpida (< 2 min):** qüestionari d'1 a 5 sobre 9 factors modificables agrupats en 4 pilars (Relacions i comunitat, Cos i salut quotidiana, Ment i sentit, Entorn i hàbits digitals), amb gràfic de radar SVG i identificació de punts forts i les 2 àrees prioritàries.
- **Pla enfocat (1–3 micro-hàbits):** límit d'hàbits actius simultanis per evitar sobrecàrrega, amb personalització i creació d'hàbits propis.
- **Registre diari breu (< 1 min):** estat d'ànim, energia, marcatge d'hàbits i nota opcional de reflexió o gratitud.
- **Progrés sense culpa:** evolució de 7 i 30 dies que mostra benestar percebut i hàbits fets sense ratxes punitives.
- **Biblioteca d'evidència (*«Per què funciona?»*):** fitxes amb magnituds, grau de suport causal, matisos, cites i bloc de determinants estructurals i límits metodològics.
- **Privacitat local + sincronització opcional amb Google Drive:** dades desades sempre primer a `localStorage` sense compte obligatori, amb exportació/importació JSON manual i sincronització opcional al fitxer visible `El meu Drive/Brúixola de Benestar/bruixola-benestar-dades.json` (`drive.file`) amb fusió intel·ligent per dia. Vegeu [CONFIGURACIO_GOOGLE_DRIVE.md](./CONFIGURACIO_GOOGLE_DRIVE.md) i [INSTRUCCIONS_US.md](./INSTRUCCIONS_US.md).

> **Avís:** Aquesta aplicació és una eina de suport als hàbits quotidians basada en evidència científica general i no substitueix professionals de la salut física o mental ni ofereix diagnòstics.

## Desenvolupament local

```bash
npm install
npm run dev
```

### Tests i compilació

```bash
npm test
npm run build
```

## Stack tècnic

- React + TypeScript + Vite
- Tailwind CSS v4
- Icones Lucide + gràfics SVG natius
- Vitest per a tests unitaris
