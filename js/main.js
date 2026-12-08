
document.addEventListener("DOMContentLoaded", function () {

    // Theme setup
    const themeButton = document.getElementById("themeToggle");
    const savedTheme = localStorage.getItem("paysphere-theme");
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

    function applyTheme(theme) {
        document.documentElement.setAttribute("data-theme", theme);

        if (themeButton) {
            themeButton.textContent = theme === "dark" ? "☀" : "☾";
            themeButton.setAttribute(
                "aria-label",
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            );
        }
    }

    applyTheme(savedTheme || (systemDark ? "dark" : "light"));

    if (themeButton) {
        themeButton.addEventListener("click", function () {
            const current = document.documentElement.getAttribute("data-theme");
            const next = current === "dark" ? "light" : "dark";

            applyTheme(next);
            localStorage.setItem("paysphere-theme", next);
        });
    }

    // Mobile navigation
    const menuButton = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    if (menuButton && navLinks) {
        menuButton.addEventListener("click", function () {
            const isOpen = navLinks.classList.toggle("open");
            menuButton.setAttribute("aria-expanded", String(isOpen));
        });

        navLinks.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                navLinks.classList.remove("open");
                menuButton.setAttribute("aria-expanded", "false");
            });
        });
    }

    // Show and hide passwords
    document.querySelectorAll(".show-password").forEach(function (button) {
        button.addEventListener("click", function () {
            const input = document.getElementById(button.dataset.password);

            if (!input) return;

            if (input.type === "password") {
                input.type = "text";
                button.textContent = "Hide";
            } else {
                input.type = "password";
                button.textContent = "Show";
            }
        });
    });

    // Forgot password: no backend route confirmed yet
    const forgotLink = document.getElementById("forgotPassword");

    if (forgotLink) {
        forgotLink.addEventListener("click", function (event) {
            event.preventDefault();
            const message = document.getElementById("loginMessage");
            message.textContent = "Password recovery is not available yet. Please contact your Super Admin.";
            message.classList.remove("success");
        });
    }
});
