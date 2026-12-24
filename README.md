# frigg-cloud-software-intern-ping-web-

## Local environment setup

The backend reads its configuration from `server/.env`. Create it from the
tracked template before starting the server:

```sh
cp server/.env.example server/.env
```

Set `MONGO_URI`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET` in
`server/.env` to your local values. Use separate, randomly generated secrets
for the JWT keys. Do not commit `.env` files; only `.env.example` templates
belong in Git.
