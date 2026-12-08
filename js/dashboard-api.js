const API_BASE_URL = "https://payroll-backend-theta.vercel.app";
async function apiRequest(path, options = {}) {
    const response = await fetch(API_BASE_URL + path, {
        credentials: "include",
        headers: {"Content-Type": "application/json", ...(options.headers || {})},
        ...options
    });
    const type = response.headers.get("content-type") || "";
    if (!response.ok) {
        let result = {};
        if (type.includes("application/json")) result = await response.json();
        throw new Error(result.message || `Request failed (${response.status}).`);
    }
    if (options.raw) return response;
    return type.includes("application/json") ? response.json() : response;
}
const PaySphereAPI = {
    me: () => apiRequest("/api/auth/me"),
    dashboard: () => apiRequest("/api/dashboard"),
    accounts: () => apiRequest("/api/accounts"),
    setAccountStatus: (username, status) => apiRequest(`/api/accounts/${encodeURIComponent(username)}/status`, {method:"PATCH", body:JSON.stringify({status})}),
    employees: () => apiRequest("/api/employees"),
    addEmployee: (body) => apiRequest("/api/employees", {method:"POST", body:JSON.stringify(body)}),
    updateEmployee: (id, body) => apiRequest(`/api/employees/${encodeURIComponent(id)}`, {method:"PUT", body:JSON.stringify(body)}),
    deleteEmployee: (id) => apiRequest(`/api/employees/${encodeURIComponent(id)}`, {method:"DELETE"}),
    calculate: (body) => apiRequest("/api/payroll/calculate", {method:"POST", body:JSON.stringify(body)}),
    process: (body) => apiRequest("/api/payroll/process", {method:"POST", body:JSON.stringify(body)}),
    history: (query="") => apiRequest("/api/payroll/history"+query),
    summary: (month) => apiRequest("/api/payroll/summary?payment_month="+encodeURIComponent(month)),
    payslip: (id) => apiRequest(`/api/payroll/${encodeURIComponent(id)}/payslip`, {raw:true}),
    logout: () => apiRequest("/api/auth/logout", {method:"POST", body:"{}"})
};