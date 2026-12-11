document.addEventListener("DOMContentLoaded", async () => {
    const $ = (id) => document.getElementById(id);
    const workspace = $("workspace");
    let currentUser = null;
    let currentRole = "";
    let employeesCache = [];

    const navItems = [
        ["overview","▦","Dashboard"],
        ["accounts","♙","Manage HR Staff","Admin"],
        ["employees","♧","Employees"],
        ["payroll","＄","Process Payroll"],
        ["history","▤","Payroll History"],
        ["summary","▥","Monthly Summary"]
    ];
    function toast(message, error=false) {
        const box=$("toast"); box.textContent=message; box.className="toast show"+(error?" error":"");
        setTimeout(()=>box.className="toast",3200);
    }
    function money(value){return "Rs. "+Number(value||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2});}
    function esc(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
    function setTitle(value){$("pageTitle").textContent=value;}
    function roleNav(){
        $("sideNav").innerHTML=navItems.filter(x=>!x[3]||x[3]===currentRole).map(x=>
            `<a href="#" class="side-link" data-page="${x[0]}"><span>${x[1]}</span>${x[2]}</a>`).join("");
        $("sideNav").querySelectorAll("a").forEach(a=>a.addEventListener("click",e=>{
            e.preventDefault(); showPage(a.dataset.page); closeMobile();
        }));
    }
    function activeNav(page){$("sideNav").querySelectorAll("a").forEach(a=>a.classList.toggle("active",a.dataset.page===page));}
    function closeMobile(){$("sidebar").classList.remove("open");$("mobileShade").classList.remove("show");}
    function themeInit(){
        const saved=localStorage.getItem("paysphere-theme");
        const theme=saved||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");
        document.documentElement.setAttribute("data-theme",theme);
        $("themeToggle").textContent=theme==="dark"?"☀":"☾";
        $("themeToggle").onclick=()=>{const next=document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark";document.documentElement.setAttribute("data-theme",next);localStorage.setItem("paysphere-theme",next);$("themeToggle").textContent=next==="dark"?"☀":"☾";};
    }
    function stat(label,value,icon){return `<div class="stat-card"><div class="stat-icon">${icon}</div><div class="stat-label">${label}</div><strong>${value}</strong></div>`;}
    function table(headers, rows, empty="No records found.") {
        if(!rows.length)return `<div class="empty-state">${empty}</div>`;
        return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
    }
    async function showPage(page){
        activeNav(page);
        try {
            if(page==="overview") return await overview();
            if(page==="accounts") return await accountsPage();
            if(page==="employees") return await employeesPage();
            if(page==="payroll") return await payrollPage();
            if(page==="history") return await historyPage();
            if(page==="summary") return await summaryPage();
        } catch(error){workspace.innerHTML=`<div class="panel"><div class="empty-state">${esc(error.message)}</div></div>`;toast(error.message,true);}
    }
    async function overview(){
        setTitle("Dashboard");
        const result=await PaySphereAPI.dashboard();
        const s=result.stats||{};
        let cards=currentRole==="Admin"
          ? stat("Total Employees",s.totalEmployees,"♧")+stat("Total HR Staff",s.totalHRStaff,"♙")+stat("Payroll Records",s.totalPayrollProcessed,"▤")+stat("Payroll Amount",money(s.totalPayrollAmount),"＄")
          : stat("Total Employees",s.totalEmployees,"♧")+stat("Full-Time",s.fullTimeEmployees,"◷")+stat("Part-Time",s.partTimeEmployees,"◴")+stat("Payroll Amount",money(s.monthlyPayroll),"＄");
        const recent=(result.recentPayroll||[]).map(r=>`<tr><td>${esc(r.employee_name)}</td><td>${esc(r.employee_id)}</td><td>${esc(r.payment_month)}</td><td>${money(r.salary?.net_salary)}</td><td>${esc(r.processing_date)}</td></tr>`);
        workspace.innerHTML=`<div class="welcome-row"><div><h2>Welcome back, ${esc(currentUser.fullName)}.</h2><p class="muted small">Here is your PaySphere workspace overview.</p></div><span class="status active">${esc(currentRole)}</span></div><div class="stat-grid">${cards}</div><section class="panel"><div class="panel-head"><h3>Recent payroll activity</h3><button class="btn btn-outline btn-sm" data-go="history">View history</button></div>${table(["Employee","Employee ID","Month","Net Salary","Processed"],recent,"No payroll has been processed yet.")}</section>`;
        workspace.querySelector("[data-go]")?.addEventListener("click",()=>showPage("history"));
    }
    async function accountsPage(){
        if(currentRole!=="Admin")throw new Error("Only Admin can manage HR accounts.");
        setTitle("Manage HR Staff");
        const result=await PaySphereAPI.accounts();
        const rows=result.accounts.filter(a=>a.role==="HR Staff").map(a=>`<tr><td>${esc(a.full_name)}</td><td>${esc(a.username)}</td><td>${esc(a.email)}</td><td><span class="status ${esc(a.status)}">${esc(a.status)}</span></td><td>${a.status==="pending"?`<button class="btn btn-primary btn-sm" data-user="${esc(a.username)}" data-status="active">Activate</button>`:""} ${a.status==="active"?`<button class="btn btn-outline btn-sm" data-user="${esc(a.username)}" data-status="inactive">Deactivate</button>`:""} ${a.status==="inactive"?`<button class="btn btn-outline btn-sm" data-user="${esc(a.username)}" data-status="active">Activate</button>`:""}</td></tr>`);
        workspace.innerHTML=`<div class="welcome-row"><div><h2>HR Staff accounts</h2><p class="muted small">Review and manage registration requests.</p></div></div><section class="panel">${table(["Full name","Username","Email","Status","Action"],rows,"No HR accounts found.")}</section>`;
        workspace.querySelectorAll("[data-user]").forEach(btn=>btn.onclick=async()=>{if(!confirm(`${btn.dataset.status==="active"?"Activate":"Deactivate"} ${btn.dataset.user}?`))return;try{const r=await PaySphereAPI.setAccountStatus(btn.dataset.user,btn.dataset.status);toast(r.message);accountsPage();}catch(e){toast(e.message,true);}});
    }
    async function employeesPage(){
        setTitle("Employees");
        const result=await PaySphereAPI.employees(); employeesCache=result.employees||[];
        const rows=employeesCache.map(e=>`<tr><td>${esc(e.employee_id)}</td><td>${esc(e.name)}</td><td>${esc(e.designation)}</td><td>${esc(e.contact)}</td><td>${esc(e.employee_type)}</td><td>${e.employee_type==="Full-Time"?money(e.monthly_basic_salary):money(e.hourly_rate)+" / hour"}</td><td><button class="btn btn-outline btn-sm" data-edit="${esc(e.employee_id)}">Edit</button> ${currentRole==="Admin"?`<button class="btn btn-danger btn-sm" data-delete="${esc(e.employee_id)}">Delete</button>`:""}</td></tr>`);
        workspace.innerHTML=`<div class="welcome-row"><div><h2>Employee management</h2><p class="muted small">Manage employee records using the existing backend fields.</p></div><button class="btn btn-primary" id="showAdd">+ Add employee</button></div><section class="panel"><div class="toolbar"><input id="employeeSearch" placeholder="Search employee..."></div><div id="employeeTable">${table(["Employee ID","Name","Designation","Contact","Type","Pay","Actions"],rows,"No employees added yet.")}</div></section><section class="panel" id="employeeFormPanel" hidden><div class="panel-head"><h3 id="employeeFormTitle">Add employee</h3><button class="btn btn-outline btn-sm" id="cancelEmployee">Close</button></div><form id="employeeForm"><div class="form-grid"><div class="field"><label>Employee ID</label><input name="employee_id" required></div><div class="field"><label>Full name</label><input name="name" required></div><div class="field"><label>Designation</label><input name="designation" required></div><div class="field"><label>Contact number</label><input name="contact" required></div><div class="field"><label>Employee type</label><select name="employee_type" id="employeeType"><option>Full-Time</option><option>Part-Time</option></select></div><div class="field salary-field" data-type="Full-Time"><label>Monthly basic salary (Rs.)</label><input name="monthly_basic_salary" type="number" min="0.01" step="0.01"></div><div class="field salary-field" data-type="Full-Time"><label>Overtime rate (Rs. per hour)</label><input name="overtime_rate" type="number" min="0" step="0.01"></div><div class="field salary-field" data-type="Part-Time"><label>Hourly rate (Rs.)</label><input name="hourly_rate" type="number" min="0.01" step="0.01"></div><div class="field salary-field" data-type="Part-Time"><label>Overtime multiplier</label><input name="overtime_multiplier" type="number" min="0.01" step="0.1" value="1.5"></div></div><div class="notice">Department, employee email and joining date are not separate fields in the current backend, so this form does not pretend to save them.</div><div class="form-actions"><button class="btn btn-primary" type="submit">Save employee</button></div></form></section>`;
        const panel=$("employeeFormPanel"), form=$("employeeForm");
        $("showAdd").onclick=()=>{form.reset();form.elements.employee_id.disabled=false;$("employeeFormTitle").textContent="Add employee";panel.hidden=false;toggleSalary();panel.scrollIntoView({behavior:"smooth"});};
        $("cancelEmployee").onclick=()=>panel.hidden=true;
        $("employeeType").onchange=toggleSalary;
        function toggleSalary(){document.querySelectorAll(".salary-field").forEach(el=>{el.hidden=el.dataset.type!==$("employeeType").value;});}
        $("employeeSearch").oninput=()=>{const q=$("employeeSearch").value.toLowerCase();workspace.querySelectorAll("#employeeTable tbody tr").forEach(tr=>tr.hidden=!tr.textContent.toLowerCase().includes(q));};
        workspace.querySelectorAll("[data-edit]").forEach(btn=>btn.onclick=()=>{const e=employeesCache.find(x=>x.employee_id===btn.dataset.edit);form.reset();form.elements.employee_id.value=e.employee_id;form.elements.employee_id.disabled=true;form.elements.name.value=e.name;form.elements.designation.value=e.designation;form.elements.contact.value=e.contact;form.elements.employee_type.value=e.employee_type;if(e.employee_type==="Full-Time"){form.elements.monthly_basic_salary.value=e.monthly_basic_salary;form.elements.overtime_rate.value=e.overtime_rate;}else{form.elements.hourly_rate.value=e.hourly_rate;form.elements.overtime_multiplier.value=e.overtime_multiplier;}$("employeeFormTitle").textContent="Update employee";panel.hidden=false;toggleSalary();panel.scrollIntoView({behavior:"smooth"});});
        workspace.querySelectorAll("[data-delete]").forEach(btn=>btn.onclick=async()=>{if(!confirm("Delete this employee? Old payroll history will be preserved."))return;try{const r=await PaySphereAPI.deleteEmployee(btn.dataset.delete);toast(r.message);employeesPage();}catch(e){toast(e.message,true);}});
        form.onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(form).entries());["monthly_basic_salary","overtime_rate","hourly_rate","overtime_multiplier"].forEach(k=>{if(v[k]!=="")v[k]=Number(v[k]);});try{let result;if(form.elements.employee_id.disabled){delete v.employee_id;result=await PaySphereAPI.updateEmployee(form.elements.employee_id.value,v);}else{result=await PaySphereAPI.addEmployee(v);}toast(result.message);employeesPage();}catch(err){toast(err.message,true);}};
    }
    async function payrollPage(){
        setTitle("Process Payroll");
        const result=await PaySphereAPI.employees();employeesCache=result.employees||[];
        const options=employeesCache.map(e=>`<option value="${esc(e.employee_id)}">${esc(e.name)} — ${esc(e.employee_id)} (${esc(e.employee_type)})</option>`).join("");
        workspace.innerHTML=`<div class="welcome-row"><div><h2>Process payroll</h2><p class="muted small">The backend performs all salary calculations and duplicate checks.</p></div></div><section class="panel"><form id="payrollForm"><div class="form-grid"><div class="field"><label>Employee</label><select name="employee_id" id="payEmployee" required><option value="">Select employee</option>${options}</select></div><div class="field"><label>Payroll month (YYYY-MM)</label><input name="payment_month" placeholder="2026-12" pattern="[0-9]{4}-[0-9]{2}" title="Format: YYYY-MM, e.g. 2026-12" required></div><div class="field"><label>Overtime hours</label><input name="overtime_hours" type="number" min="0" step="0.01" value="0"></div><div class="field" id="workingField" hidden><label>Total working hours</label><input name="working_hours" type="number" min="0" step="0.01"></div><div class="field"><label>Tax rate (%)</label><input name="tax_rate" type="number" min="0" max="100" step="0.01" value="0"></div><div class="field"><label>Other deductions (Rs.)</label><input name="other_deductions" type="number" min="0" step="0.01" value="0"></div></div><div class="form-actions"><button class="btn btn-outline" type="button" id="previewPayroll">Calculate preview</button><button class="btn btn-primary" type="submit">Process payroll</button></div></form><div id="salaryPreview"></div></section>`;
        $("payEmployee").onchange=()=>{$("workingField").hidden=employeesCache.find(e=>e.employee_id===$("payEmployee").value)?.employee_type!=="Part-Time";};
        function payload(){const f=$("payrollForm");const v=Object.fromEntries(new FormData(f).entries());["overtime_hours","working_hours","tax_rate","other_deductions"].forEach(k=>{if(v[k]!==undefined&&v[k]!=="")v[k]=Number(v[k]);});if(v.working_hours==="")delete v.working_hours;return v;}
        $("previewPayroll").onclick=async()=>{try{const r=await PaySphereAPI.calculate(payload());const s=r.salary;$("salaryPreview").innerHTML=`<div class="panel" style="margin-top:20px"><h3>Backend salary preview</h3><div class="stat-grid">${stat("Gross salary",money(s.gross_salary),"＄")}${stat("Deductions",money(s.total_deductions),"−")}${stat("Net salary",money(s.net_salary),"✓")}</div><p class="small muted">Basic / regular pay: ${money(s.basic_or_regular_pay)} · Overtime: ${money(s.overtime_pay)} · Tax: ${money(s.tax_deduction)}</p></div>`;}catch(e){toast(e.message,true);}};
        $("payrollForm").onsubmit=async e=>{e.preventDefault();if(!confirm("Process payroll for this employee and month?"))return;try{const r=await PaySphereAPI.process(payload());toast(r.message);$("salaryPreview").innerHTML=`<div class="notice">Payroll saved. Record ID: ${esc(r.record.record_id)}</div>`;}catch(err){toast(err.message,true);}};
    }
    async function historyPage(){
        setTitle("Payroll History");
        workspace.innerHTML=`<div class="welcome-row"><div><h2>Payroll history</h2><p class="muted small">Search payroll records and download generated payslips.</p></div></div><section class="panel"><div class="toolbar"><input id="historySearch" placeholder="Search employee or ID"><input id="historyMonth" type="month"><button class="btn btn-primary btn-sm" id="filterHistory">Apply filters</button><button class="btn btn-outline btn-sm" id="clearHistory">Clear</button></div><div id="historyTable" class="loading-state">Loading records...</div></section>`;
        async function load(){const q=$("historySearch").value.toLowerCase(),m=$("historyMonth").value;const result=await PaySphereAPI.history(m?"?payment_month="+encodeURIComponent(m):"");const records=(result.records||[]).filter(r=>(r.employee_name+" "+r.employee_id).toLowerCase().includes(q));const rows=records.map(r=>`<tr><td>${esc(r.employee_name)}</td><td>${esc(r.employee_id)}</td><td>${esc(r.payment_month)}</td><td>${money(r.salary.gross_salary)}</td><td>${money(r.salary.total_deductions)}</td><td>${money(r.salary.net_salary)}</td><td>${esc(r.processing_date)}</td><td><button class="btn btn-outline btn-sm" data-slip="${esc(r.record_id)}">PDF</button></td></tr>`);$("historyTable").innerHTML=table(["Employee","ID","Month","Gross","Deductions","Net","Processed","Payslip"],rows,"No payroll records match your search.");$("historyTable").querySelectorAll("[data-slip]").forEach(b=>b.onclick=()=>downloadSlip(b.dataset.slip));}
        $("filterHistory").onclick=load;$("clearHistory").onclick=()=>{$("historySearch").value="";$("historyMonth").value="";load();};await load();
    }
    async function downloadSlip(id){try{const response=await PaySphereAPI.payslip(id);const blob=await response.blob();const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`Payslip_${id}.pdf`;a.click();URL.revokeObjectURL(url);toast("Payslip downloaded.");}catch(e){toast(e.message,true);}}
    async function summaryPage(){
        setTitle("Monthly Summary");
        const now=new Date(),month=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0");
        workspace.innerHTML=`<div class="welcome-row"><div><h2>Monthly payroll summary</h2><p class="muted small">Totals calculated by the existing payroll service.</p></div></div><section class="panel"><div class="toolbar"><input type="month" id="summaryMonth" value="${month}"><button class="btn btn-primary btn-sm" id="loadSummary">View summary</button></div><div id="summaryResult" class="empty-state">Select a month and view its summary.</div></section>`;
        $("loadSummary").onclick=async()=>{try{const r=await PaySphereAPI.summary($("summaryMonth").value),s=r.summary;$("summaryResult").innerHTML=`<div class="stat-grid">${stat("Employees paid",s.total_employees_paid,"♧")}${stat("Gross salaries",money(s.total_gross_salaries),"＄")}${stat("Total deductions",money(s.total_deductions),"−")}${stat("Net salaries",money(s.total_net_salaries),"✓")}</div><p class="small muted">Tax deductions: ${money(s.total_tax_deductions)} · Other deductions: ${money(s.total_other_deductions)}</p>`;}catch(e){toast(e.message,true);}};
        $("loadSummary").click();
    }

    $("mobileMenu").onclick=()=>{$("sidebar").classList.add("open");$("mobileShade").classList.add("show");};
    $("mobileShade").onclick=closeMobile;
    $("logoutButton").onclick=async()=>{try{await PaySphereAPI.logout();location.href="login.html";}catch(e){toast(e.message,true);}};
    $("notifications").onclick=()=>toast("No notification service is available in the current backend.");
    themeInit();
    try{
        const result=await PaySphereAPI.me();currentUser=result.user;currentRole=currentUser.role;
        if(!["Admin","HR Staff"].includes(currentRole)){workspace.innerHTML='<div class="panel"><h2>Employee portal unavailable</h2><p class="muted">The current backend does not support Employee login accounts yet. Only Admin and HR Staff accounts can sign in.</p></div>';return;}
        $("sideName").textContent=currentUser.fullName;$("sideRole").textContent=currentRole;$("topName").textContent=currentUser.fullName;
        $("avatar").textContent=currentUser.fullName.charAt(0).toUpperCase();$("topAvatar").textContent=currentUser.fullName.charAt(0).toUpperCase();
        roleNav();await showPage("overview");
    }catch(error){workspace.innerHTML=`<div class="panel empty-state">${esc(error.message)}<p style="margin-top:12px"><a class="btn btn-primary" href="login.html">Go to login</a></p></div>`;}
});