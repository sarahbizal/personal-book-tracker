*Deploying to Digital Ocean*

I went with Digital Ocean's App Platform because it builds and runs the app straight from GitHub, so I don't have a Linux server to look after. Claude helped me compare the options and set this up. The settings are in `.do/app.yaml`.

There are four parts:
- `client` is the React site
- `api` is the Express server. It shares an address with the site so the login cookie works
- `migrate` runs the database migrations before each deploy goes live
- `db` is the Postgres database


*First Deploy*

1. Run the security audit and fix or write down what it finds
2. Run `npm run hash-password` from `server/` with a new password that I don't use for local dev
3. Install Digital Ocean's command line tool with `brew install doctl`, then log in with `doctl auth init`
4. Connect GitHub to App Platform in the Digital Ocean dashboard and give it access to this repo only
5. Copy the settings outside the repo with `cp .do/app.yaml ~/book-tracker-app.yaml`. The password hash goes in the copy so it never ends up on GitHub
6. In the copy, add the hash to the `envs` list under the `api` service

```
      - key: ADMIN_PASSWORD_HASH
        scope: RUN_TIME
        type: SECRET
        value: "<the hash from step 2>"
```
7. Check the settings and the monthly cost with `doctl apps propose --spec ~/book-tracker-app.yaml`
8. Create the app with `doctl apps create --spec ~/book-tracker-app.yaml`. Digital Ocean encrypts the hash
9. Delete the copy with `rm ~/book-tracker-app.yaml`

Don't skip the hash and plan to add it later. The server won't start without it, and a failed first deploy can leave the small database [without the right permissions](https://docs.digitalocean.com/support/how-do-i-fix-a-permission-denied-for-schema-public-error-in-my-dev-database/).


*What to Check After the First Deploy*

- The `migrate` job and the server can both connect to the database. If there's a certificate error, the connection settings need Digital Ocean's certificate
- The `migrate` job has permission to create schemas. If it says "permission denied", delete the database, make a new one, and deploy again. If that doesn't fix it, I'll need the managed database
- The book list loads
- Opening a book's page directly works, and so does refreshing it
- Logging in works and I'm still logged in after a refresh
- The login limit counts each visitor separately. Get the password wrong 6 times on my laptop, then log in from my phone with wifi off
- The limit can't be dodged with a made up address. Wait 15 minutes after the last check, then run this. Five 401s and then a 429 is what I want. Six 401s means anyone can get around the limit

```
    for i in 1 2 3 4 5 6; do curl -s -o /dev/null -w "%{http_code}\n" -H "do-connecting-ip: 203.0.113.$i" -H "Content-Type: application/json" -d '{"password":"nope"}' https://<app address>/api/v1/auth/login; done
```


*Later Deploys*

Merging to `main` doesn't deploy anything. I turned that off so the security audit always comes first. To deploy, use the Deploy button in the dashboard.

Changing the settings takes a few more steps. Updating replaces all of them, so using `.do/app.yaml` directly would probably erase the password hash and the server wouldn't start.

1. Download the live settings outside the repo with `doctl apps spec get <app id> > ~/book-tracker-app.yaml`. The hash should show up encrypted, starting with `EV[`
2. Make the same change in that file and in `.do/app.yaml`
3. Run `doctl apps update <app id> --spec ~/book-tracker-app.yaml`. Add `--update-sources` if the change needs new code from `main` too
4. Delete the downloaded file and don't commit it


*Backups*

The small database doesn't have backups, and it's deleted if the app is deleted. It also only accepts connections from the app, so I can't export a copy from my laptop. I need to have backups sorted out before I add my real books. The managed database has daily backups built in but costs more.
