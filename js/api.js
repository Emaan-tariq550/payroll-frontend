
const API_BASE_URL = "https://payroll-backend-theta.vercel.app";

const API_ENDPOINTS = {
    login: "/api/auth/login",
    register: "/api/auth/register"
};

async function sendRequest(endpoint, data) {
    const response = await fetch(API_BASE_URL + endpoint, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(data)
    });

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error("The server returned an invalid response.");
    }

    if (!response.ok) {
        throw new Error(result.message || "Request failed.");
    }

    return result;
}


// LOGIN
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const message = document.getElementById("loginMessage");
        const button = document.getElementById("loginButton");

        const identity = document.getElementById("loginIdentity").value.trim();
        const password = document.getElementById("loginPassword").value;
        const remember = document.getElementById("rememberMe").checked;

        message.textContent = "";
        message.classList.remove("success");

        if (!identity || !password) {
            message.textContent = "Please enter your login details.";
            return;
        }

        button.disabled = true;
        button.textContent = "Signing in...";

        try {
            const result = await sendRequest(API_ENDPOINTS.login, {
                identity: identity,
                password: password,
                remember: remember
            });

            if (!result.success) {
                throw new Error(result.message || "Login was not successful.");
            }

            message.textContent = result.message || "Login successful.";
            message.classList.add("success");

            window.location.href = "dashboard.html";

        } catch (error) {
            message.textContent = error.message;
        } finally {
            button.disabled = false;
            button.textContent = "Login to PaySphere";
        }
    });
}


// REGISTRATION
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const message = document.getElementById("registerMessage");
        const button = document.getElementById("registerButton");

        const fullName = document.getElementById("fullName").value.trim();
        const username = document.getElementById("username").value.trim();
        const email = document.getElementById("registerEmail").value.trim();
        const phone = document.getElementById("phone").value.trim();
        const password = document.getElementById("registerPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        message.textContent = "";
        message.classList.remove("success");

        if (!fullName || !username || !email || !phone || !password || !confirmPassword) {
            message.textContent = "Please complete all fields.";
            return;
        }

        if (password.length < 8) {
            message.textContent = "Password must contain at least 8 characters.";
            return;
        }

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match.";
            return;
        }

        button.disabled = true;
        button.textContent = "Submitting...";

        try {
            const result = await sendRequest(API_ENDPOINTS.register, {
                full_name: fullName,
                username: username,
                email: email,
                phone: phone,
                password: password,
                confirm_password: confirmPassword
            });

            if (!result.success) {
                throw new Error(result.message || "Registration failed.");
            }

            message.textContent =
                result.message ||
                "Registration submitted. Your HR Staff account is pending Super Admin approval.";

            message.classList.add("success");
            registerForm.reset();

        } catch (error) {
            message.textContent = error.message;
        } finally {
            button.disabled = false;
            button.textContent = "Submit Registration";
        }
    });
}
