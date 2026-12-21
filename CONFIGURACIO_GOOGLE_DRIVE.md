# Com activar la sincronització amb Google Drive (3 minuts, gratuït)

L'aplicació es connecta directament del navegador al Google Drive de cada usuari sense cap servidor intermedi, mitjançant **Google Identity Services (OAuth 2.0)** i el permís mínim `drive.file` (només dona accés al fitxer `Brúixola de Benestar/bruixola-benestar-dades.json` creat per la pròpia app).

Només cal crear un **OAuth 2.0 Client ID** gratuït a Google Cloud Console:

## Pas 1. Crear un projecte a Google Cloud
1. Obre https://console.cloud.google.com/ i inicia sessió amb el teu compte de Google.
2. Al selector superior de projectes, fes clic a **Nou projecte**, posa-li per exemple `Bruixola de Benestar` i prem **Crear**.

## Pas 2. Activar la Google Drive API
1. Al menú lateral, ves a **API i serveis → Biblioteca** (*APIs & Services → Library*).
2. Cerca **Google Drive API**, obre-la i prem **Activar** (*Enable*).

## Pas 3. Configurar la pantalla de consentiment (OAuth)
1. Ves a **Google Auth Platform → Públic / Marca** (o *API i serveis → Pantalla de consentiment OAuth*).
2. Tria tipus **Extern** (*External*).
3. Omple els camps bàsics:
   - **Nom de l'aplicació:** `Brúixola de Benestar`
   - **Correu d'assistència i desenvolupador:** el teu correu electrònic.
4. A **Àmbits (*Scopes*)**, afegeix `https://www.googleapis.com/auth/drive.file`.
5. **Qui podrà iniciar sessió:**
   - **Mode «Proves» (*Testing*):** funciona a l'instant sense revisió de Google per a fins a **100 usuaris de prova** que afegeixis manualment per correu electrònic a *Usuaris de prova*. Ideal per a ús personal o un grup conegut!
   - **Mode «Producció» (*In production*):** per obrir-ho a qualsevol persona del món sense llista prèvia. Com que `drive.file` és un àmbit no restringit, el procés de verificació és senzill (mentre està pendent, Google mostra un avís temporal d'*aplicació no verificada*).

## Pas 4. Crear el Client ID (Aplicació web)
1. Ves a **API i serveis → Credencials** (*Credentials*) → **+ Crear credencials → ID de client OAuth**.
2. **Tipus d'aplicació:** *Aplicació web* (*Web application*).
3. **Nom:** `Brúixola de Benestar Web`.
4. A **Orígens de JavaScript autoritzats** (*Authorized JavaScript origins*), afegeix:
   - `https://xarxadefavors.cat`
   - `http://localhost:5173`
   - `http://127.0.0.1:4173`
   *(No cal omplir «URI de redirecció autoritzats» perquè s'usa el flux popup de Google Identity Services.)*
5. Prem **Crear** i copia l'**ID de client** (tindrà una forma similar a `1234567890-abcdefg.apps.googleusercontent.com`).

## Pas 5. Configurar el Client ID al projecte
1. Crea un fitxer `.env.local` a la carpeta del projecte (aquest fitxer ja està ignorat a `.gitignore`):
   ```env
   VITE_GOOGLE_CLIENT_ID=EL_TEU_CLIENT_ID.apps.googleusercontent.com
   ```
2. Prova-ho en local amb `npm.cmd run dev` o compila i republica a GitHub Pages amb `npm.cmd run build` (el Client ID públic d'OAuth per a apps web és segur d'incloure al bundle del navegador; la seguretat la controla Google mitjançant la llista d'orígens autoritzats del pas 4).
