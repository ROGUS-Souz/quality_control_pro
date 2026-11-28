import subprocess
import time
import urllib.request
import pytest
from playwright.sync_api import sync_playwright

BASE_URL = "http://127.0.0.1:4173"


def wait_for_server(url: str, timeout: float = 20.0):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.3)
    raise RuntimeError(f"Preview server did not start at {url} within {timeout}s")


@pytest.fixture(scope="module")
def preview_server():
    proc = subprocess.Popen(
        ["npm.cmd", "--prefix", "frontend", "run", "preview", "--", "--host", "127.0.0.1", "--port", "4173", "--strictPort"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
        text=True,
    )
    try:
        wait_for_server(BASE_URL)
        yield BASE_URL
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


def test_e2e_auth_guards_login_3d_and_mobile(preview_server):
    console_errors = []
    page_errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1280, "height": 800})
        page = context.new_page()

        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: page_errors.append(str(err)))

        # 1. Protected routes redirect unauthenticated users to /login
        for route in ["/", "/super-admin", "/dashboard-gestao", "/checklists/oleo"]:
            page.goto(f"{preview_server}{route}", wait_until="networkidle")
            assert "/login" in page.url, f"Expected redirect to /login from {route}, got {page.url}"

        # 2. LoginPage renders clean email + password inputs without demo switchers
        email_input = page.locator('input[type="email"]')
        password_input = page.locator('input[type="password"]')
        assert email_input.is_visible()
        assert password_input.is_visible()
        assert email_input.input_value() == ""
        assert password_input.input_value() == ""

        body_text = page.locator("body").inner_text()
        assert "Quality@Pro" not in body_text
        assert "rodrigoggusmao" not in body_text

        # 3. 3D Canvas mounts or WebGL fallback renders cleanly
        has_canvas = page.locator("canvas").count() > 0
        has_fallback = page.locator("text=Cozinha Industrial Operacional 3D").count() > 0
        assert has_canvas or has_fallback, "Expected 3D canvas or graceful WebGL fallback on LoginPage"

        # 4. Invalid login shows inline error feedback without crashing
        email_input.fill("usuario.invalido@example.com")
        password_input.fill("senha_errada_123")
        page.locator('button[type="submit"]').click()
        page.wait_for_timeout(1500)
        assert "/login" in page.url

        # 5. Mobile viewport (<768px) layout check: no horizontal overflow
        page.set_viewport_size({"width": 375, "height": 812})
        page.wait_for_timeout(300)
        overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        assert overflow <= 2, f"Horizontal overflow detected on mobile viewport: {overflow}px"

        browser.close()

    assert len(page_errors) == 0, f"Uncaught page errors: {page_errors}"
    unexpected_console = [e for e in console_errors if "400" not in e and "Invalid login" not in e and "Failed to load resource" not in e]
    assert len(unexpected_console) == 0, f"Unexpected console errors: {unexpected_console}"
