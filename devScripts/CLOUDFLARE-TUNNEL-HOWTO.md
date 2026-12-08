# Cloudflare tunnel to the dev server



Exposes the local dev server (port **8080** unless `ENV_PORT` says otherwise) over HTTPS, for testing on real
devices (phones, BrowserStack). HTTPS matters: the `session_token` cookie is `secure`, so a plain
`http://<LAN-IP>:8080` will not keep you logged in.

## Quick tunnel (no account; the URL changes every run)

1. Install `cloudflared` once, then open a new terminal so it is on the PATH:
   ```powershell
   winget install --id Cloudflare.cloudflared
   ```
2. Start the dev server as usual.
3. In another terminal:
   ```powershell
   cloudflared tunnel --url http://localhost:8080
   ```
   It prints a URL like `https://random-words.trycloudflare.com`.
4. **Set `ENV_PUBLIC_ORIGIN` to that URL and restart the dev server.** Login links, the email logo and the OAuth
   redirect URIs are all built from it; left at `localhost`, logging in through the tunnel breaks.
5. On the device, open `https://<that-host>/` (add `?tapdebug` when using `tapDebug.js`, see its header).

## Named tunnel (stable hostname; needs a domain on Cloudflare)

```powershell
cloudflared tunnel login                         # browser opens; authorize your zone
cloudflared tunnel create crowdpoll-dev          # credentials go to ~/.cloudflared/<id>.json
cloudflared tunnel route dns crowdpoll-dev dev.yourdomain.com
cloudflared tunnel run --url http://localhost:8080 crowdpoll-dev
```

```text
  The three steps fit together like this:

  1. cloudflared tunnel create crowdpoll-dev creates a tunnel with that name in your Cloudflare account. It writes its credentials to ~/.cloudflared/<uuid>.json.
  2. cloudflared tunnel route dns crowdpoll-dev dev.yourdomain.com adds a DNS record pointing dev.yourdomain.com at that tunnel.
  3. cloudflared tunnel run ... crowdpoll-dev looks up that tunnel's credentials, connects to Cloudflare as that tunnel, and sends its traffic to --url.
```

Set `ENV_PUBLIC_ORIGIN=https://dev.yourdomain.com` once. With `ENV_SIGNIN_METHOD` set to `oauth` or `both`, also
register that origin's redirect URIs in each provider's console. A stable hostname means doing that only once,
whereas a quick tunnel's URL changes every run.

## When done

Ctrl+C the `cloudflared` terminal and set `ENV_PUBLIC_ORIGIN` back to the localhost origin.
