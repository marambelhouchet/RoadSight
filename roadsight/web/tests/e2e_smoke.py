import asyncio, re
from playwright.async_api import async_playwright, expect

B = __import__("os").environ.get("RS_BASE", "http://localhost:3000")
errors = []

async def login(pg, email):
    await pg.goto(f"{B}/login")
    await pg.fill("input[type=email]", email)
    await pg.fill("input[type=password]", "demo1234")
    await pg.click("button[type=submit]")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}, locale="fr-FR")
        pg = await ctx.new_page()
        pg.on("pageerror", lambda e: errors.append(f"PAGEERROR {e}"))
        pg.on("console", lambda m: errors.append(f"CONSOLE {m.text}") if m.type == "error" and "tile.openstreetmap" not in m.text and "Failed to load resource" not in m.text else None)

        # 1. Conducteur : connexion -> /driver
        await login(pg, "conducteur@roadsight.tn")
        await pg.wait_for_url(re.compile(r".*/driver$"), timeout=15000)
        print("1 OK driver home:", await pg.locator("h1").first.inner_text())

        # 2. Démarrer : avertissement, puis consentement (1re fois), puis session
        await pg.get_by_role("button", name="Démarrer la session").click()
        await pg.get_by_role("dialog").get_by_role("button", name="J’ai compris").click()
        await pg.get_by_role("dialog").get_by_role("button", name="Accepter").wait_for(timeout=5000)
        await pg.get_by_role("dialog").get_by_role("button", name="Accepter").click()
        await pg.wait_for_url(re.compile(r".*/driver/session/\d+$"), timeout=15000)
        print("2 OK live session URL:", pg.url)

        # 3. Session en direct : REC visible, cadres apparaissent, bouton stop
        await expect(pg.get_by_text("REC", exact=True)).to_be_visible()
        await pg.wait_for_timeout(3500)
        count_txt = await pg.get_by_text(re.compile(r"détection")).first.inner_text()
        print("3 OK live counter:", count_txt)
        await pg.get_by_role("button", name="ARRÊTER LA SESSION").click()
        await pg.get_by_role("dialog").get_by_role("button", name="Arrêter", exact=True).click()
        await pg.wait_for_url(re.compile(r".*/driver/history$"), timeout=15000)
        await pg.wait_for_timeout(1500)
        rows = await pg.locator("table tbody tr").count()
        print("3b OK history rows:", rows)

        # 4. Carte en conducteur (lecture)
        await pg.goto(f"{B}/map")
        await pg.wait_for_selector(".leaflet-container", timeout=15000)
        await pg.wait_for_timeout(1500)
        paths = await pg.locator(".leaflet-overlay-pane path").count()
        print("4 OK map leaflet paths:", paths)

        # 5. Admin
        await ctx.clear_cookies()
        await login(pg, "admin@roadsight.tn")
        await pg.wait_for_url(re.compile(r".*/admin$"), timeout=15000)
        await pg.wait_for_selector("svg.recharts-surface", timeout=15000)
        charts = await pg.locator("svg.recharts-surface").count()
        kpi = await pg.locator("section[aria-label='Tableau de bord'] p.text-3xl").all_inner_texts()
        print("5 OK admin charts:", charts, "KPIs:", kpi)

        # 6. Admin : /admin/driver interdit pour conducteur déjà vérifié ; ici admin voit la file
        await pg.goto(f"{B}/admin/review")
        await pg.wait_for_selector("table tbody tr", timeout=15000)
        before = await pg.locator("table tbody tr").count()
        await pg.locator("table tbody tr").first.click()
        await pg.keyboard.press("v")
        await expect(pg.get_by_text("1 détection(s) mises à jour.")).to_be_visible(timeout=8000)
        print("6a OK notice bulkDone visible")
        after = await pg.locator("table tbody tr").count()
        print(f"6 OK review: avant={before} après={after}")

        # 7. Utilisateurs : rôle de soi verrouillé
        await pg.goto(f"{B}/admin/users")
        await pg.wait_for_selector("table tbody tr", timeout=15000)
        locked = await pg.get_by_text("Gestionnaire démo").locator("xpath=ancestor::tr").inner_text()
        print("7 OK users row (self):", locked.replace("\n", " | ")[:90])

        # 8. Arabe RTL sur la page d'accueil conducteur
        await pg.goto(f"{B}/settings")
        await pg.get_by_role("button", name="Passer en arabe").first.click()
        await pg.wait_for_function("document.documentElement.dir === 'rtl'", timeout=10000)
        await pg.goto(f"{B}/admin")
        await pg.wait_for_selector("h1", timeout=15000)
        print("8 OK arabic dir:", await pg.evaluate("document.documentElement.dir"), "h1:", await pg.locator("h1").first.inner_text())

        # 9. Erreurs JS
        print("ERRORS:", errors[:10] if errors else "aucune")
        await b.close()

asyncio.run(main())
