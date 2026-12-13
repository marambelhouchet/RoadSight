"""Test de bout en bout de l'espace administrateur : connexion, tableau de bord, carte, validation, utilisateurs, modèle, exports, déconnexion, refus conducteur.
Usage : RS_BASE=http://localhost:3000 python tests/e2e_admin.py
Comptes requis : admin@roadsight.tn et conducteur@roadsight.tn (mot de passe demo1234)."""
import asyncio, re
from playwright.async_api import async_playwright, expect
import os
B=os.environ.get("RS_BASE","http://localhost:3000")
async def login(pg, email, pwd="demo1234"):
    await pg.goto(f"{B}/login")
    await pg.fill("#login-email", email); await pg.fill("#login-password", pwd)
    await pg.get_by_role("button", name=re.compile("Se connecter")).click()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width":1440,"height":900}, locale="fr-FR")
        pg = await ctx.new_page()
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
        # 1. Landing publique
        await pg.goto(f"{B}/"); await pg.wait_for_timeout(1500)
        print("1 landing h1:", (await pg.locator("h1").first.inner_text())[:60])
        print("  sections:", await pg.locator("section[id]").count())
        await pg.screenshot(path="/tmp/A_landing.png", full_page=False)
        # 2. Admin protégé puis connexion
        await pg.goto(f"{B}/admin"); await pg.wait_for_url("**/login**", timeout=10000)
        print("2 guard ok, now at:", pg.url.replace(B,""))
        await login(pg, "admin@roadsight.tn")
        await pg.wait_for_url(re.compile(r".*/admin$"), timeout=20000)
        await pg.wait_for_timeout(2500)
        kpis = await pg.locator("body").inner_text()
        print("3 dashboard reached; contains 'Détections' :", "Détections" in kpis or "détections" in kpis.lower())
        print("  svg charts:", await pg.locator("svg.recharts-surface").count())
        await pg.screenshot(path="/tmp/A_admin.png")
        # 4. Carte admin
        await pg.goto(f"{B}/admin/map"); await pg.wait_for_timeout(3000)
        print("4 map leaflet:", await pg.locator(".leaflet-container").count(), "| selects:", await pg.locator("select").count())
        await pg.screenshot(path="/tmp/A_map.png")
        # 5. Validation : touche V sur la première ligne, requête PATCH attendue
        await pg.goto(f"{B}/admin/review"); await pg.wait_for_timeout(2500)
        rows_before = await pg.locator("tbody tr").count()
        patched = {"n":0}
        pg.on("request", lambda r: patched.__setitem__("n", patched["n"]+1) if r.method=="PATCH" and "/detections/" in r.url else None)
        await pg.locator("body").click(position={"x":5,"y":5})
        await pg.keyboard.press("v"); await pg.wait_for_timeout(2500)
        print(f"5 review rows={rows_before}, PATCH sent on 'v': {patched['n']>0}")
        await pg.keyboard.press("?"); await pg.wait_for_timeout(600)
        print("  help dialog visible:", await pg.get_by_role("dialog").count()>0)
        await pg.keyboard.press("Escape")
        await pg.screenshot(path="/tmp/A_review.png")
        # 6. Utilisateurs : son propre rôle verrouillé
        await pg.goto(f"{B}/admin/users"); await pg.wait_for_timeout(2500)
        print("6 users rows:", await pg.locator("tbody tr").count(), "| lock/'Vous' shown:", await pg.get_by_text(re.compile("Vous|verrouill", re.I)).count()>0)
        # 7. Modèle
        await pg.goto(f"{B}/admin/model"); await pg.wait_for_timeout(1500)
        print("7 model 'Non mesuré' shown:", await pg.get_by_text("Non mesuré").count()>0 or await pg.get_by_text("Non mesur").count()>0)
        # 8. Exports
        await pg.goto(f"{B}/admin/exports"); await pg.wait_for_timeout(2000)
        print("8 exports page text len:", len((await pg.locator('body').inner_text())))
        # 9. Déconnexion
        await pg.goto(f"{B}/admin"); await pg.wait_for_timeout(1500)
        await pg.get_by_role("button", name=re.compile("Se déconnecter|déconnexion", re.I)).click()
        await pg.wait_for_url(re.compile(r".*/login.*"), timeout=10000)
        print("9 logout -> login:", pg.url.replace(B,""))
        # 10. Conducteur refusé
        await login(pg, "conducteur@roadsight.tn")
        await pg.wait_for_timeout(2500)
        print("10 driver login shows forbidden:", await pg.get_by_text(re.compile("rôle administrateur")).count()>0, "| url:", pg.url.replace(B,""))
        print("PAGE ERRORS:", errs[:5] if errs else "none")
        await b.close()
asyncio.run(main())
