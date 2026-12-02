// Sample company criteria for demonstration.
// These are NOT verified current recruitment criteria.

const defaultCompanies = [
    {
        id: 1,
        name: "Capgemini",
        minCgpa: 7,
        minTenth: 60,
        minTwelfth: 60,
        maxBacklogs: 0
    },
    {
        id: 2,
        name: "Infosys",
        minCgpa: 6.5,
        minTenth: 60,
        minTwelfth: 60,
        maxBacklogs: 0
    },
    {
        id: 3,
        name: "TCS",
        minCgpa: 7,
        minTenth: 60,
        minTwelfth: 60,
        maxBacklogs: 0
    },
    {
        id: 4,
        name: "Wipro",
        minCgpa: 6,
        minTenth: 50,
        minTwelfth: 50,
        maxBacklogs: 1
    }
];

const COMPANY_KEY = "placeready_companies_v1";
const STUDENT_KEY = "placeready_students_v1";
const USER_KEY = "placeready_current_user_v1";

let companies = loadData(COMPANY_KEY, defaultCompanies);
let students = loadData(STUDENT_KEY, []);
let currentUser = null;


// Load saved data from the browser.
function loadData(key, defaultValue) {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : defaultValue;
    } catch (error) {
        return defaultValue;
    }
}


// Save data in the browser.
function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}


// Show a page and hide the other pages.
function showPage(pageId) {
    document.getElementById("loginPage").classList.add("hidden");
    document.getElementById("studentPage").classList.add("hidden");
    document.getElementById("adminPage").classList.add("hidden");

    document.getElementById(pageId).classList.remove("hidden");
}


// Login function.
function login() {
    const role = document.getElementById("loginRole").value;
    const name = document.getElementById("loginName").value.trim();
    const password = document.getElementById("loginPassword").value;

    if (name === "" || password === "") {
        alert("Please enter your name and password.");
        return;
    }

    currentUser = {
        role: role,
        name: name
    };

    localStorage.setItem(USER_KEY, JSON.stringify(currentUser));

    if (role === "student") {
        openStudentDashboard();
    } else {
        openAdminDashboard();
    }
}


// Student dashboard.
function openStudentDashboard() {
    showPage("studentPage");

    const savedStudent = students.find(
        student => student.name.toLowerCase() === currentUser.name.toLowerCase()
    );

    if (savedStudent) {
        fillStudentForm(savedStudent);
        displayStudentProfile(savedStudent);
        displayEligibility(savedStudent);
    } else {
        document.getElementById("studentName").value = currentUser.name;
        document.getElementById("studentResults").textContent =
            "Enter and save your academic details to check eligibility.";
    }
}


// Put saved student data into the form.
function fillStudentForm(student) {
    document.getElementById("studentName").value = student.name;
    document.getElementById("rollNumber").value = student.rollNumber;
    document.getElementById("branch").value = student.branch;
    document.getElementById("year").value = student.year;
    document.getElementById("cgpa").value = student.cgpa;
    document.getElementById("tenth").value = student.tenth;
    document.getElementById("twelfth").value = student.twelfth;
    document.getElementById("backlogs").value = student.backlogs;
}


// Save student profile.
document.getElementById("studentForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const student = {
        name: document.getElementById("studentName").value.trim(),
        rollNumber: document.getElementById("rollNumber").value.trim(),
        branch: document.getElementById("branch").value.trim(),
        year: document.getElementById("year").value,
        cgpa: Number(document.getElementById("cgpa").value),
        tenth: Number(document.getElementById("tenth").value),
        twelfth: Number(document.getElementById("twelfth").value),
        backlogs: Number(document.getElementById("backlogs").value)
    };

    if (
        student.cgpa < 0 || student.cgpa > 10 ||
        student.tenth < 0 || student.tenth > 100 ||
        student.twelfth < 0 || student.twelfth > 100 ||
        student.backlogs < 0
    ) {
        alert("Please enter valid academic details.");
        return;
    }

    if (student.name === "" || student.rollNumber === "") {
        alert("Please enter your name and roll number.");
        return;
    }

    // Replace an existing profile with the same name, or add a new one.
    const index = students.findIndex(
        item => item.name.toLowerCase() === student.name.toLowerCase()
    );

    if (index >= 0) {
        students[index] = student;
    } else {
        students.push(student);
    }

    saveData(STUDENT_KEY, students);

    displayStudentProfile(student);
    displayEligibility(student);

    sendStudentToJava(student);
});


// Display profile information.
function displayStudentProfile(student) {
    document.getElementById("profileDetails").innerHTML = `
        <p><strong>Name:</strong> ${escapeHTML(student.name)}</p>
        <p><strong>Roll Number:</strong> ${escapeHTML(student.rollNumber)}</p>
        <p><strong>Branch:</strong> ${escapeHTML(student.branch)}</p>
        <p><strong>Year:</strong> ${escapeHTML(student.year)}</p>
        <p><strong>CGPA:</strong> ${student.cgpa}</p>
        <p><strong>10th:</strong> ${student.tenth}%</p>
        <p><strong>12th / Diploma:</strong> ${student.twelfth}%</p>
        <p><strong>Active Backlogs:</strong> ${student.backlogs}</p>
    `;
}


// Check a student's eligibility for one company.
function checkEligibility(student, company) {
    const reasons = [];

    if (student.cgpa < company.minCgpa) {
        reasons.push(`CGPA must be at least ${company.minCgpa}`);
    }

    if (student.tenth < company.minTenth) {
        reasons.push(`10th percentage must be at least ${company.minTenth}%`);
    }

    if (student.twelfth < company.minTwelfth) {
        reasons.push(
            `12th / Diploma percentage must be at least ${company.minTwelfth}%`
        );
    }

    if (student.backlogs > company.maxBacklogs) {
        reasons.push(
            `Maximum allowed active backlogs: ${company.maxBacklogs}`
        );
    }

    return reasons;
}


// Show eligibility results returned by Java.
// If Java is unavailable, use the existing JavaScript calculation.
async function displayEligibility(student) {
    const container = document.getElementById("studentResults");

    if (companies.length === 0) {
        container.textContent = "No companies have been added yet.";
        return;
    }

    container.textContent = "Checking eligibility with Java...";

    try {
        const response = await fetch(
            "http://localhost:8080/api/eligibility",
            {
                method: "POST",
                headers: {
                    "Content-Type": "text/plain"
                },
                body: JSON.stringify(student)
            }
        );

        if (!response.ok) {
            throw new Error("Java eligibility endpoint returned an error.");
        }

        const data = await response.json();
        renderEligibilityResults(data.results || []);

    } catch (error) {
        console.warn(
            "Java eligibility check failed; using browser calculation.",
            error
        );

        renderEligibilityResults(
            companies.map(company => {
                const reasons = checkEligibility(student, company);

                return {
                    companyName: company.name,
                    eligible: reasons.length === 0,
                    reasons: reasons
                };
            })
        );
    }

    function renderEligibilityResults(results) {
        if (results.length === 0) {
            container.textContent = "No companies have been added yet.";
            return;
        }

        container.innerHTML = results.map(result => `
            <div class="result">
                <h3>${escapeHTML(result.companyName)}</h3>

                <p class="${result.eligible ? "eligible" : "not-eligible"}">
                    ${result.eligible
                        ? "You are eligible"
                        : "You are not eligible"}
                </p>

                ${
                    result.eligible
                    ? "<p>You meet all the criteria entered for this company.</p>"
                    : `<p><strong>Reason(s):</strong></p>
                       <ul>${(result.reasons || []).map(reason =>
                           `<li>${escapeHTML(reason)}</li>`
                       ).join("")}</ul>`
                }
            </div>
        `).join("");
    }
}


// Admin dashboard.
function openAdminDashboard() {
    showPage("adminPage");
    displayAdminDashboard();
}


// Display admin summary, companies, and students.
function displayAdminDashboard() {
    const completeStudents = students.filter(student =>
        student.rollNumber &&
        Number.isFinite(student.cgpa) &&
        Number.isFinite(student.tenth) &&
        Number.isFinite(student.twelfth) &&
        Number.isFinite(student.backlogs)
    );

    document.getElementById("summary").innerHTML = `
        <p><strong>Total registered students:</strong> ${completeStudents.length}</p>
        <p><strong>Total companies:</strong> ${companies.length}</p>
    `;

    displayCompanyTable();
    displayStudentTable();
}


// Show company criteria and eligible student counts.
function displayCompanyTable() {
    const container = document.getElementById("companyTable");

    if (companies.length === 0) {
        container.textContent = "No companies added.";
        return;
    }

    container.innerHTML = `
        <div class="table-wrap">
            <table>
                <tr>
                    <th>Company</th>
                    <th>Min CGPA</th>
                    <th>10th %</th>
                    <th>12th / Diploma %</th>
                    <th>Max Backlogs</th>
                    <th>Eligible Students</th>
                    <th>Actions</th>
                </tr>

                ${companies.map(company => {
                    const eligibleCount = students.filter(student =>
                        checkEligibility(student, company).length === 0
                    ).length;

                    return `
                        <tr>
                            <td>${escapeHTML(company.name)}</td>
                            <td>${company.minCgpa}</td>
                            <td>${company.minTenth}%</td>
                            <td>${company.minTwelfth}%</td>
                            <td>${company.maxBacklogs}</td>
                            <td>${eligibleCount}</td>
                            <td>
                                <button onclick="editCompany(${company.id})">
                                    Edit
                                </button>

                                <button class="danger"
                                    onclick="deleteCompany(${company.id})">
                                    Delete
                                </button>
                            </td>
                        </tr>
                    `;
                }).join("")}
            </table>
        </div>
    `;
}


// Add or update company.
document.getElementById("companyForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const idValue = document.getElementById("companyId").value;

    const company = {
        id: idValue ? Number(idValue) : Date.now(),
        name: document.getElementById("companyName").value.trim(),
        minCgpa: Number(document.getElementById("minCgpa").value),
        minTenth: Number(document.getElementById("minTenth").value),
        minTwelfth: Number(document.getElementById("minTwelfth").value),
        maxBacklogs: Number(document.getElementById("maxBacklogs").value)
    };

    if (
        company.name === "" ||
        company.minCgpa < 0 || company.minCgpa > 10 ||
        company.minTenth < 0 || company.minTenth > 100 ||
        company.minTwelfth < 0 || company.minTwelfth > 100 ||
        company.maxBacklogs < 0
    ) {
        alert("Please enter valid company criteria.");
        return;
    }

    if (idValue) {
        const index = companies.findIndex(item => item.id === company.id);

        if (index !== -1) {
            companies[index] = company;
        }
    } else {
        companies.push(company);
    }

    saveData(COMPANY_KEY, companies);

    syncCompaniesToJava();

    resetCompanyForm();
    displayAdminDashboard();

    // Refresh results if the current user is a student.
    if (currentUser && currentUser.role === "student") {
        const student = students.find(
            item => item.name.toLowerCase() === currentUser.name.toLowerCase()
        );

        if (student) {
            displayEligibility(student);
        }
    }

    alert("Company details saved.");
});


// Load company details into the form for editing.
function editCompany(id) {
    const company = companies.find(item => item.id === id);

    if (!company) return;

    document.getElementById("companyId").value = company.id;
    document.getElementById("companyName").value = company.name;
    document.getElementById("minCgpa").value = company.minCgpa;
    document.getElementById("minTenth").value = company.minTenth;
    document.getElementById("minTwelfth").value = company.minTwelfth;
    document.getElementById("maxBacklogs").value = company.maxBacklogs;

    document.getElementById("companyForm").scrollIntoView({
        behavior: "smooth"
    });
}


// Delete a company.
function deleteCompany(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this company?"
    );

    if (!confirmed) return;

    companies = companies.filter(company => company.id !== id);

    saveData(COMPANY_KEY, companies);

    syncCompaniesToJava();

    displayAdminDashboard();
    resetCompanyForm();
}


// Clear the company form.
function resetCompanyForm() {
    document.getElementById("companyForm").reset();
    document.getElementById("companyId").value = "";
}


// Display all saved student profiles to the admin.
function displayStudentTable() {
    const container = document.getElementById("studentTable");

    if (students.length === 0) {
        container.textContent = "No student profiles have been saved yet.";
        return;
    }

    container.innerHTML = `
        <div class="table-wrap">
            <table>
                <tr>
                    <th>Name</th>
                    <th>Roll Number</th>
                    <th>Branch</th>
                    <th>CGPA</th>
                    <th>10th %</th>
                    <th>12th / Diploma %</th>
                    <th>Backlogs</th>
                    <th>Eligible Companies</th>
                </tr>

                ${students.map(student => {
                    const eligibleCompanies = companies.filter(company =>
                        checkEligibility(student, company).length === 0
                    );

                    return `
                        <tr>
                            <td>${escapeHTML(student.name)}</td>
                            <td>${escapeHTML(student.rollNumber)}</td>
                            <td>${escapeHTML(student.branch)}</td>
                            <td>${student.cgpa}</td>
                            <td>${student.tenth}%</td>
                            <td>${student.twelfth}%</td>
                            <td>${student.backlogs}</td>
                            <td>
                                ${eligibleCompanies.length
                                    ? eligibleCompanies.map(company =>
                                        escapeHTML(company.name)
                                      ).join(", ")
                                    : "None"}
                            </td>
                        </tr>
                    `;
                }).join("")}
            </table>
        </div>
    `;
}


// Escape text before displaying user-entered values in HTML.
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function(character) {
        const replacements = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return replacements[character];
    });
}


// Send the current company criteria to Java.
async function syncCompaniesToJava() {
    try {
        const response = await fetch(
            "http://localhost:8080/api/companies",
            {
                method: "POST",
                headers: {
                    "Content-Type": "text/plain"
                },
                body: JSON.stringify(companies)
            }
        );

        if (!response.ok) {
            throw new Error("Could not save company criteria in Java.");
        }

    } catch (error) {
        console.error(
            "Could not sync company criteria with Java:",
            error
        );

        alert(
            "Company details were saved in this browser, but could not be synced with Java. Check that the Java server is running."
        );
    }
}


// Load company criteria from Java when the website starts.
async function initializeCompanySync() {
    try {
        const response = await fetch(
            "http://localhost:8080/api/companies"
        );

        if (!response.ok) {
            throw new Error("Could not load company criteria from Java.");
        }

        const serverCompanies = await response.json();

        if (
            Array.isArray(serverCompanies) &&
            serverCompanies.length > 0
        ) {
            companies = serverCompanies;
            saveData(COMPANY_KEY, companies);
        } else {
            await syncCompaniesToJava();
        }

    } catch (error) {
        console.warn(
            "Java company sync is not available yet. Browser-stored companies will be used.",
            error
        );
    }
}


// Logout and return to the login screen.
function logout() {
    currentUser = null;

    localStorage.removeItem(USER_KEY);

    document.getElementById("loginName").value = "";
    document.getElementById("loginPassword").value = "";

    showPage("loginPage");
}


// Start on the login screen.
showPage("loginPage");

initializeCompanySync();


// Test the Java server connection.
async function testJavaServer() {
    const status = document.getElementById("serverStatus");

    status.textContent = "Connecting to Java server...";

    try {
        const response = await fetch(
            "http://localhost:8080/api/status"
        );

        if (!response.ok) {
            throw new Error("Server returned an error.");
        }

        const data = await response.json();

        status.textContent = "Success! " + data.message;

    } catch (error) {
        status.textContent =
            "Connection failed. Check whether the Java server is running.";
    }
}


// Send student details to Java.
async function sendStudentToJava(student) {
    try {
        const response = await fetch(
            "http://localhost:8080/api/student",
            {
                method: "POST",
                headers: {
                    "Content-Type": "text/plain"
                },
                body: JSON.stringify(student)
            }
        );

        if (!response.ok) {
            throw new Error("Server error: " + response.status);
        }

        const result = await response.json();

        alert(result.message);

    } catch (error) {
        alert(
            "Could not send student details to Java. Check that the Java server is running."
        );

        console.error(error);
    }
}