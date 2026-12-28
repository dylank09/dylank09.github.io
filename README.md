# Dylan Kearney

[dylank09.github.io](https://dylank09.github.io/) is a static portfolio with a
woven Celtic knot, a playable GAA handball court and a globe, all drawn in WebGL2
with no libraries.

## Run locally

From the repository root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the portfolio](http://127.0.0.1:8000/) or jump straight to
[the handball court](http://127.0.0.1:8000/#play). No build or package install
is required.

## Publish

GitHub Pages serves the root of `main`. Push a commit to `main` to deploy.
Check the [deployment runs](https://github.com/dylank09/dylank09.github.io/actions)
and verify the live site after deployment.

The linked CV is public. Check its contact details before committing a new PDF;
replacing it does not remove older copies from Git history.
