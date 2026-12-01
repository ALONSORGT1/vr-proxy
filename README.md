# vr-proxy (Vercel)

Es el proxy inverso REST del Anexo B. Publica `https://vr-proxy-jet.vercel.app/api/*` y lo reenvía a `https://geoplay.duckdns.org/api/*`, que es Nginx en EC2.

> Dominio configurado: `geoplay.duckdns.org` (IP elástica `44.223.190.147`).

## Publicar (paso 11)
1. Crea el repositorio `vr-proxy` en GitHub y sube esta carpeta (`git remote add origin …` y `git push -u origin main`).
2. En Vercel: **Add New → Project → Import** el repositorio. Framework Preset: **Other**. Pulsa **Deploy** y anota `https://vr-proxy-jet.vercel.app`.
3. Comprueba el preflight CORS (la respuesta debe ser 2xx con `Access-Control-Allow-Origin` exacto):
   ```powershell
   curl.exe -i -X OPTIONS https://vr-proxy-jet.vercel.app/api/intentos -H "Origin: https://alonsorgt1.github.io" -H "Access-Control-Request-Method: POST" -H "Access-Control-Request-Headers: authorization,content-type"
   ```
   Para la batería completa:
   ```powershell
   ..\backend\deploy\probar_api.ps1 -Base https://vr-proxy-jet.vercel.app -Origin https://alonsorgt1.github.io
   ```

### Demostración HTTP (paso 11.2, opcional y temporal)
Antes de activar TLS, puedes demostrar el tramo HTTP **solo** con `GET /api/health`. Usa un rewrite temporal con `"source": "/api/health", "destination": "http://IP_ELASTICA/api/health"` colocado *antes* del general. Nunca envíes tokens por HTTP. Quítalo en la versión final.

## Qué NO hace
- No guarda en caché datos: FastAPI responde `Cache-Control: no-store`.
- No duplica CORS: lo resuelve FastAPI.
- No transporta el WebSocket: el monitor usa `wss://DOMINIO/ws/monitor` directo a Nginx.
