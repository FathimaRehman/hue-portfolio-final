
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const EMPTY_FORM = {
    title: "",
    category: "",
    description: "",
    url: "",
};

export default function AdminPage() {
    // Authentication
    const [checkingSession, setCheckingSession] = useState(true);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [adminEmail, setAdminEmail] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loginLoading, setLoginLoading] = useState(false);
    const [loginError, setLoginError] = useState("");

    // Dashboard
    const [activeTab, setActiveTab] = useState("projects");
    const [projects, setProjects] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [loadingData, setLoadingData] = useState(false);
    const [savingProject, setSavingProject] = useState(false);
    const [search, setSearch] = useState("");

    // Project form
    const [form, setForm] = useState(EMPTY_FORM);
    const [editingId, setEditingId] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState("");

    // Messages
    const [message, setMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    // Load dashboard information
    const loadDashboardData = useCallback(async () => {
        setLoadingData(true);
        setErrorMessage("");

        try {
            const [projectsRes, bookingsRes] = await Promise.all([
                fetch("/api/projects", { cache: "no-store" }),
                fetch("/api/booking", { cache: "no-store" }),
            ]);

            const projectsData = await projectsRes.json();

            if (projectsRes.ok && Array.isArray(projectsData.projects)) {
                setProjects(projectsData.projects);
            } else {
                setErrorMessage(
                    projectsData.message || "Unable to load projects."
                );
            }

            if (bookingsRes.ok) {
                const bookingsData = await bookingsRes.json();

                if (Array.isArray(bookingsData.bookings)) {
                    setBookings(bookingsData.bookings);
                }
            }
        } catch (error) {
            console.error("Dashboard load error:", error);
            setErrorMessage("Unable to connect to PocketBase.");
        } finally {
            setLoadingData(false);
        }
    }, []);

    // Check existing admin session
    useEffect(() => {
        let isMounted = true;

        async function checkSession() {
            try {
                const response = await fetch("/api/admin/session", {
                    cache: "no-store",
                });

                const data = await response.json();

                if (isMounted && data.authenticated) {
                    setIsLoggedIn(true);
                    setAdminEmail(data.admin?.email || "");
                    await loadDashboardData();
                }
            } catch (error) {
                console.error("Session check error:", error);
            } finally {
                if (isMounted) {
                    setCheckingSession(false);
                }
            }
        }

        checkSession();

        return () => {
            isMounted = false;
        };
    }, [loadDashboardData]);

    // Login
    const handleLogin = async (event) => {
        event.preventDefault();

        if (loginLoading) return;

        setLoginLoading(true);
        setLoginError("");

        try {
            const response = await fetch("/api/admin/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: email.trim(),
                    password,
                }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                setLoginError(
                    data.message || "Incorrect email or password."
                );
                return;
            }

            setIsLoggedIn(true);
            setAdminEmail(data.admin?.email || email.trim());
            setPassword("");

            await loadDashboardData();
        } catch (error) {
            console.error("Login error:", error);
            setLoginError("Unable to reach the server.");
        } finally {
            setLoginLoading(false);
        }
    };

    // Reset project form
    const resetProjectForm = () => {
        setForm(EMPTY_FORM);
        setImageFile(null);
        setImagePreview("");
        setEditingId(null);

        const fileInput = document.getElementById("project-image");

        if (fileInput) {
            fileInput.value = "";
        }
    };

    // Logout
    const handleLogout = async () => {
        try {
            await fetch("/api/admin/logout", {
                method: "POST",
            });
        } catch (error) {
            console.error("Logout error:", error);
        }

        setIsLoggedIn(false);
        setAdminEmail("");
        setEmail("");
        setPassword("");
        setLoginError("");
        setProjects([]);
        setBookings([]);
        setSearch("");
        resetProjectForm();
        setMessage("");
        setErrorMessage("");
    };

    // Update text inputs
    const handleInputChange = (event) => {
        const { name, value } = event.target;

        setForm((previousForm) => ({
            ...previousForm,
            [name]: value,
        }));
    };

    // Select image and create preview
    const handleImageChange = (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            setErrorMessage("Please select a JPG, PNG, or WEBP image.");
            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setErrorMessage("Image size must be less than 5 MB.");
            event.target.value = "";
            return;
        }

        setErrorMessage("");
        setMessage("");
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
    };

    // Add or update project
    const handleSaveProject = async (event) => {
        event.preventDefault();

        if (savingProject) return;

        if (!form.title.trim() || !form.category.trim()) {
            setErrorMessage("Please enter the project title and category.");
            return;
        }

        if (!editingId && !imageFile) {
            setErrorMessage("Please select a project image.");
            return;
        }

        setSavingProject(true);
        setMessage("");
        setErrorMessage("");

        try {
            const isEditing = editingId !== null;

            const endpoint = isEditing
                ? `/api/projects/${editingId}`
                : "/api/projects";

            // FormData is required for file uploads
            const formData = new FormData();

            formData.append("title", form.title.trim());
            formData.append("category", form.category.trim());
            formData.append("description", form.description.trim());
            formData.append("url", form.url.trim());

            if (imageFile) {
                formData.append("image", imageFile);
            }

            const response = await fetch(endpoint, {
                method: isEditing ? "PATCH" : "POST",
                body: formData,
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                if (response.status === 401) {
                    setIsLoggedIn(false);
                }

                setErrorMessage(data.message || "Could not save project.");
                return;
            }

            if (isEditing) {
                setProjects((previousProjects) =>
                    previousProjects.map((project) =>
                        project.id === editingId
                            ? data.project
                            : project
                    )
                );

                setMessage("Project updated successfully.");
            } else {
                setProjects((previousProjects) => [
                    data.project,
                    ...previousProjects,
                ]);

                setMessage("Project added successfully.");
            }

            resetProjectForm();
        } catch (error) {
            console.error("Save project error:", error);
            setErrorMessage("Unable to save project to PocketBase.");
        } finally {
            setSavingProject(false);
        }
    };

    // Edit project
    const handleEdit = (project) => {
        setForm({
            title: project.title || "",
            category: project.category || "",
            description: project.description || "",
            url: project.url || "",
        });

        setEditingId(project.id);
        setImageFile(null);
        setImagePreview(project.imageUrl || "");
        setMessage("");
        setErrorMessage("");

        const fileInput = document.getElementById("project-image");

        if (fileInput) {
            fileInput.value = "";
        }

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    // Delete project
    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this project?"
        );

        if (!confirmed) return;

        setMessage("");
        setErrorMessage("");

        try {
            const response = await fetch(`/api/projects/${id}`, {
                method: "DELETE",
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                if (response.status === 401) {
                    setIsLoggedIn(false);
                }

                setErrorMessage(data.message || "Unable to delete project.");
                return;
            }

            setProjects((previousProjects) =>
                previousProjects.filter((project) => project.id !== id)
            );

            if (editingId === id) {
                resetProjectForm();
            }

            setMessage("Project deleted successfully.");
        } catch (error) {
            console.error("Delete error:", error);
            setErrorMessage("Unable to delete project.");
        }
    };

    // Cancel editing
    const handleCancelEdit = () => {
        resetProjectForm();
        setMessage("");
        setErrorMessage("");
    };

    // Search projects
    const filteredProjects = projects.filter((project) => {
        const searchText = search.toLowerCase();

        return (
            (project.title || "").toLowerCase().includes(searchText) ||
            (project.category || "").toLowerCase().includes(searchText) ||
            (project.description || "").toLowerCase().includes(searchText)
        );
    });

    // Session loading
    if (checkingSession) {
        return (
            <main style={styles.loginPage}>
                <div style={styles.loginCard}>
                    <div style={styles.logo}>FR.</div>
                    <p style={styles.eyebrow}>POCKETBASE ADMIN</p>
                    <h1 style={styles.loginTitle}>Checking session...</h1>
                </div>
            </main>
        );
    }

    // Login screen
    if (!isLoggedIn) {
        return (
            <main style={styles.loginPage}>
                <div style={styles.loginCard}>
                    <Link href="/" style={styles.backLink}>
                        ← Back to portfolio
                    </Link>

                    <div style={styles.logo}>FR.</div>

                    <p style={styles.eyebrow}>POCKETBASE ADMINISTRATION</p>
                    <h1 style={styles.loginTitle}>Welcome back</h1>

                    <p style={styles.loginSubtitle}>
                        Sign in with your PocketBase superuser account to
                        manage projects and bookings.
                    </p>

                    <form onSubmit={handleLogin} style={styles.loginForm}>
                        <label style={styles.label} htmlFor="admin-email">
                            Email address
                        </label>

                        <input
                            id="admin-email"
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="Enter your PocketBase superuser email"
                            autoComplete="username"
                            required
                            style={styles.input}
                        />

                        <label style={styles.label} htmlFor="admin-password">
                            Password
                        </label>

                        <input
                            id="admin-password"
                            type="password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            required
                            style={styles.input}
                        />

                        {loginError && (
                            <p role="alert" style={styles.error}>
                                {loginError}
                            </p>
                        )}

                        <button
                            type="submit"
                            style={styles.primaryButton}
                            disabled={loginLoading}
                        >
                            {loginLoading
                                ? "Signing in..."
                                : "Login to Dashboard →"}
                        </button>
                    </form>

                    <p style={styles.loginFooter}>
                        Powered by PocketBase
                    </p>
                </div>
            </main>
        );
    }

    // Dashboard
    return (
        <main style={styles.dashboardPage}>
            <aside style={styles.sidebar}>
                <Link href="/" style={styles.sidebarLogo}>
                    FR<span style={{ color: "#a78bfa" }}>.</span>
                </Link>

                <p style={styles.sidebarLabel}>MENU</p>

                <button
                    type="button"
                    onClick={() => setActiveTab("projects")}
                    style={
                        activeTab === "projects"
                            ? styles.activeMenuButton
                            : styles.sidebarButtonLink
                    }
                >
                    <span>▦</span> Projects
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab("bookings")}
                    style={
                        activeTab === "bookings"
                            ? styles.activeMenuButton
                            : styles.sidebarButtonLink
                    }
                >
                    <span>◷</span> Bookings ({bookings.length})
                </button>

                <Link href="/projects" style={styles.sidebarLink}>
                    <span>▣</span> View Projects
                </Link>

                <div style={styles.sidebarBottom}>
                    <p style={styles.adminName}>Fathima Rehman</p>

                    <p style={styles.adminRole}>
                        {adminEmail || "PocketBase Superuser"}
                    </p>

                    <button
                        onClick={handleLogout}
                        style={styles.logoutButton}
                    >
                        ↪ Logout
                    </button>
                </div>
            </aside>

            <section style={styles.mainContent}>
                <header style={styles.topbar}>
                    <div>
                        <p style={styles.eyebrow}>POCKETBASE OVERVIEW</p>
                        <h1 style={styles.dashboardTitle}>
                            Admin Dashboard
                        </h1>
                    </div>

                    <div style={styles.topbarActions}>
                        <button
                            type="button"
                            onClick={loadDashboardData}
                            style={styles.refreshButton}
                            disabled={loadingData}
                        >
                            {loadingData ? "Refreshing..." : "↻ Refresh"}
                        </button>

                        <Link href="/" style={styles.viewSiteButton}>
                            View Website ↗
                        </Link>
                    </div>
                </header>

                {errorMessage && (
                    <p role="alert" style={styles.bannerError}>
                        {errorMessage}
                    </p>
                )}

                <section style={styles.statsGrid}>
                    <div style={styles.statCard}>
                        <p style={styles.statLabel}>TOTAL PROJECTS</p>
                        <h2 style={styles.statNumber}>{projects.length}</h2>
                        <p style={styles.statDescription}>
                            Stored in PocketBase
                        </p>
                    </div>

                    <div style={styles.statCard}>
                        <p style={styles.statLabel}>SEARCH RESULTS</p>
                        <h2 style={styles.statNumber}>
                            {filteredProjects.length}
                        </h2>
                        <p style={styles.statDescription}>
                            Projects matching your search
                        </p>
                    </div>

                    <div style={styles.statCard}>
                        <p style={styles.statLabel}>MEETING BOOKINGS</p>
                        <h2 style={styles.statNumber}>{bookings.length}</h2>
                        <p style={styles.statDescription}>
                            Saved booking requests
                        </p>
                    </div>
                </section>

                {activeTab === "projects" ? (
                    <section style={styles.contentGrid}>
                        {/* Project form */}
                        <div style={styles.panel}>
                            <div style={styles.panelHeader}>
                                <p style={styles.eyebrow}>
                                    {editingId ? "EDIT PROJECT" : "NEW PROJECT"}
                                </p>

                                <h2 style={styles.panelTitle}>
                                    {editingId
                                        ? "Update project"
                                        : "Add a project"}
                                </h2>
                            </div>

                            <form
                                onSubmit={handleSaveProject}
                                style={styles.projectForm}
                            >
                                <label style={styles.label} htmlFor="project-title">
                                    Project title *
                                </label>

                                <input
                                    id="project-title"
                                    name="title"
                                    value={form.title}
                                    onChange={handleInputChange}
                                    placeholder="Enter project name"
                                    required
                                    style={styles.input}
                                />

                                <label
                                    style={styles.label}
                                    htmlFor="project-category"
                                >
                                    Category *
                                </label>

                                <input
                                    id="project-category"
                                    name="category"
                                    value={form.category}
                                    onChange={handleInputChange}
                                    placeholder="e.g. WordPress Development"
                                    required
                                    style={styles.input}
                                />

                                <label
                                    style={styles.label}
                                    htmlFor="project-description"
                                >
                                    Description
                                </label>

                                <textarea
                                    id="project-description"
                                    name="description"
                                    value={form.description}
                                    onChange={handleInputChange}
                                    placeholder="Describe your project"
                                    rows={4}
                                    style={styles.textarea}
                                />

                                <label style={styles.label} htmlFor="project-url">
                                    Project URL
                                </label>

                                <input
                                    id="project-url"
                                    name="url"
                                    type="text"
                                    value={form.url}
                                    onChange={handleInputChange}
                                    placeholder="https://example.com"
                                    style={styles.input}
                                />

                                {/* Image upload */}
                                <label
                                    style={styles.label}
                                    htmlFor="project-image"
                                >
                                    Project Image *
                                </label>

                                <input
                                    id="project-image"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleImageChange}
                                    style={styles.fileInput}
                                />

                                <p style={styles.imageHelp}>
                                    JPG, PNG or WEBP. Maximum size: 5 MB.
                                    {editingId
                                        ? " Leave empty to keep the current image."
                                        : ""}
                                </p>

                                {/* Image preview */}
                                {imagePreview && (
                                    <div style={styles.previewContainer}>
                                        <img
                                            src={imagePreview}
                                            alt="Project preview"
                                            style={styles.previewImage}
                                        />

                                        <button
                                            type="button"
                                            style={styles.removeImageButton}
                                            onClick={() => {
                                                setImageFile(null);
                                                setImagePreview(
                                                    editingId
                                                        ? projects.find(
                                                            (project) =>
                                                                project.id === editingId
                                                        )?.imageUrl || ""
                                                        : ""
                                                );

                                                const input =
                                                    document.getElementById(
                                                        "project-image"
                                                    );

                                                if (input) input.value = "";
                                            }}
                                        >
                                            Remove selected image
                                        </button>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    style={styles.primaryButton}
                                    disabled={savingProject}
                                >
                                    {savingProject
                                        ? "Saving..."
                                        : editingId
                                            ? "Save Changes"
                                            : "+ Add Project"}
                                </button>

                                {editingId && (
                                    <button
                                        type="button"
                                        onClick={handleCancelEdit}
                                        style={styles.cancelButton}
                                    >
                                        Cancel Editing
                                    </button>
                                )}

                                {message && (
                                    <p role="status" style={styles.successMessage}>
                                        {message}
                                    </p>
                                )}
                            </form>
                        </div>

                        {/* Project list */}
                        <div style={styles.panel}>
                            <div style={styles.panelHeader}>
                                <p style={styles.eyebrow}>
                                    PORTFOLIO CONTENT
                                </p>

                                <h2 style={styles.panelTitle}>
                                    Manage Projects
                                </h2>
                            </div>

                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search projects..."
                                style={styles.searchInput}
                            />

                            <div style={styles.projectList}>
                                {loadingData ? (
                                    <div style={styles.emptyState}>
                                        Loading projects from PocketBase...
                                    </div>
                                ) : filteredProjects.length === 0 ? (
                                    <div style={styles.emptyState}>
                                        <p>No projects found.</p>
                                        <span>
                                            Add your first project using the form.
                                        </span>
                                    </div>
                                ) : (
                                    filteredProjects.map((project) => (
                                        <article
                                            key={project.id}
                                            style={styles.projectCard}
                                        >
                                            {project.imageUrl && (
                                                <img
                                                    src={project.imageUrl}
                                                    alt={project.title}
                                                    style={styles.projectImage}
                                                />
                                            )}

                                            <div style={styles.projectInfo}>
                                                <h3 style={styles.projectTitle}>
                                                    {project.title}
                                                </h3>

                                                <span style={styles.categoryTag}>
                                                    {project.category}
                                                </span>

                                                <p style={styles.projectDescription}>
                                                    {project.description}
                                                </p>

                                                {project.url &&
                                                    project.url !== "#" && (
                                                        <a
                                                            href={project.url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            style={styles.projectUrl}
                                                        >
                                                            Visit project ↗
                                                        </a>
                                                    )}
                                            </div>

                                            <div style={styles.actionButtons}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(project)}
                                                    style={styles.editButton}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDelete(project.id)
                                                    }
                                                    style={styles.deleteButton}
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </article>
                                    ))
                                )}
                            </div>
                        </div>
                    </section>
                ) : (
                    /* Bookings */
                    <section style={styles.panel}>
                        <div style={styles.panelHeader}>
                            <p style={styles.eyebrow}>MEETING REQUESTS</p>

                            <h2 style={styles.panelTitle}>
                                Bookings from PocketBase
                            </h2>
                        </div>

                        <div style={styles.projectList}>
                            {loadingData ? (
                                <div style={styles.emptyState}>
                                    Loading bookings...
                                </div>
                            ) : bookings.length === 0 ? (
                                <div style={styles.emptyState}>
                                    No meeting bookings yet.
                                </div>
                            ) : (
                                bookings.map((booking) => (
                                    <article
                                        key={booking.id}
                                        style={styles.projectCard}
                                    >
                                        <div style={styles.projectInfo}>
                                            <h3 style={styles.projectTitle}>
                                                {booking.fullName}
                                            </h3>

                                            <span style={styles.categoryTag}>
                                                {booking.email}
                                            </span>

                                            <p style={styles.projectDescription}>
                                                Requested:{" "}
                                                {new Date(
                                                    booking.dateTime
                                                ).toLocaleString()}
                                            </p>

                                            <p style={styles.projectDescription}>
                                                {booking.agenda}
                                            </p>
                                        </div>
                                    </article>
                                ))
                            )}
                        </div>
                    </section>
                )}
            </section>
        </main>
    );
}

const styles = {
    loginPage: {
        minHeight: "100vh",
        background: "#090812",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        color: "#fff",
        fontFamily: "Arial, sans-serif",
    },
    loginCard: {
        width: "100%",
        maxWidth: "430px",
        padding: "42px",
        background: "#151321",
        border: "1px solid #302942",
        borderRadius: "20px",
        boxShadow: "0 25px 80px rgba(0,0,0,.4)",
    },
    backLink: {
        color: "#aaa3bd",
        textDecoration: "none",
        fontSize: "13px",
    },
    logo: {
        width: "48px",
        height: "48px",
        display: "grid",
        placeItems: "center",
        background: "#7c3aed",
        borderRadius: "13px",
        fontSize: "20px",
        fontWeight: "bold",
        marginTop: "35px",
    },
    eyebrow: {
        color: "#a78bfa",
        fontSize: "11px",
        fontWeight: "bold",
        letterSpacing: "2px",
        margin: "25px 0 10px",
    },
    loginTitle: {
        fontSize: "32px",
        margin: "0 0 10px",
    },
    loginSubtitle: {
        color: "#aaa3bd",
        fontSize: "14px",
        lineHeight: 1.6,
        marginBottom: "30px",
    },
    loginForm: {
        display: "flex",
        flexDirection: "column",
        gap: "12px",
    },
    label: {
        color: "#d7d1e5",
        fontSize: "13px",
        fontWeight: "600",
        marginTop: "8px",
    },
    input: {
        width: "100%",
        boxSizing: "border-box",
        padding: "14px",
        borderRadius: "9px",
        border: "1px solid #39334b",
        background: "#0e0c18",
        color: "#fff",
        fontSize: "14px",
        outline: "none",
    },
    textarea: {
        width: "100%",
        boxSizing: "border-box",
        padding: "14px",
        borderRadius: "9px",
        border: "1px solid #39334b",
        background: "#0e0c18",
        color: "#fff",
        fontSize: "14px",
        resize: "vertical",
        fontFamily: "Arial, sans-serif",
    },
    fileInput: {
        width: "100%",
        boxSizing: "border-box",
        padding: "12px",
        borderRadius: "9px",
        border: "1px dashed #62458a",
        background: "#0e0c18",
        color: "#d7d1e5",
        fontSize: "13px",
    },
    imageHelp: {
        color: "#918aa3",
        fontSize: "11px",
        lineHeight: 1.5,
        margin: "0",
    },
    previewContainer: {
        marginTop: "8px",
        padding: "10px",
        background: "#100e19",
        border: "1px solid #39334b",
        borderRadius: "10px",
    },
    previewImage: {
        width: "100%",
        height: "190px",
        objectFit: "cover",
        borderRadius: "8px",
        display: "block",
    },
    removeImageButton: {
        marginTop: "10px",
        padding: "8px 12px",
        color: "#ff9ba9",
        background: "transparent",
        border: "1px solid #693447",
        borderRadius: "7px",
        cursor: "pointer",
        fontSize: "12px",
    },
    primaryButton: {
        width: "100%",
        padding: "15px",
        border: "none",
        borderRadius: "9px",
        background: "linear-gradient(120deg, #7c3aed, #9b5cf6)",
        color: "#fff",
        fontWeight: "bold",
        fontSize: "14px",
        cursor: "pointer",
        marginTop: "12px",
    },
    error: {
        color: "#ff8585",
        fontSize: "13px",
        margin: "3px 0",
    },
    bannerError: {
        color: "#ff9ba9",
        background: "#321b27",
        border: "1px solid #693447",
        borderRadius: "10px",
        padding: "12px 16px",
        fontSize: "13px",
        marginBottom: "20px",
    },
    loginFooter: {
        color: "#777087",
        fontSize: "12px",
        textAlign: "center",
        marginTop: "30px",
    },
    dashboardPage: {
        minHeight: "100vh",
        display: "flex",
        background: "#0c0a14",
        color: "#fff",
        fontFamily: "Arial, sans-serif",
    },
    sidebar: {
        width: "235px",
        flexShrink: 0,
        background: "#14111f",
        borderRight: "1px solid #282337",
        padding: "30px 20px",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
    },
    sidebarLogo: {
        color: "#fff",
        textDecoration: "none",
        fontSize: "28px",
        fontWeight: "bold",
        marginBottom: "55px",
    },
    sidebarLabel: {
        color: "#777087",
        fontSize: "10px",
        letterSpacing: "2px",
        fontWeight: "bold",
        marginBottom: "15px",
    },
    activeMenuButton: {
        background: "#302044",
        color: "#c4a5fd",
        padding: "14px",
        borderRadius: "9px",
        fontSize: "14px",
        marginBottom: "10px",
        border: "none",
        textAlign: "left",
        cursor: "pointer",
    },
    sidebarButtonLink: {
        background: "transparent",
        color: "#aaa3bd",
        padding: "14px",
        borderRadius: "9px",
        fontSize: "14px",
        marginBottom: "10px",
        border: "none",
        textAlign: "left",
        cursor: "pointer",
    },
    sidebarLink: {
        color: "#aaa3bd",
        textDecoration: "none",
        padding: "14px",
        fontSize: "14px",
    },
    sidebarBottom: {
        marginTop: "auto",
        borderTop: "1px solid #302942",
        paddingTop: "20px",
    },
    adminName: {
        fontSize: "14px",
        fontWeight: "bold",
        margin: "0 0 5px",
    },
    adminRole: {
        color: "#918aa3",
        fontSize: "12px",
        margin: "0 0 20px",
        wordBreak: "break-word",
    },
    logoutButton: {
        width: "100%",
        padding: "12px",
        borderRadius: "8px",
        border: "1px solid #493044",
        color: "#ff9999",
        background: "transparent",
        cursor: "pointer",
        textAlign: "left",
    },
    mainContent: {
        flex: 1,
        minWidth: 0,
        padding: "35px",
    },
    topbar: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "20px",
        marginBottom: "30px",
    },
    topbarActions: {
        display: "flex",
        alignItems: "center",
        gap: "10px",
    },
    refreshButton: {
        color: "#d8c4ff",
        background: "#1c172b",
        border: "1px solid #39334b",
        padding: "12px 14px",
        borderRadius: "8px",
        fontSize: "13px",
        cursor: "pointer",
    },
    dashboardTitle: {
        fontSize: "29px",
        margin: "0",
    },
    viewSiteButton: {
        color: "#c4a5fd",
        border: "1px solid #49376a",
        padding: "12px 16px",
        borderRadius: "8px",
        textDecoration: "none",
        fontSize: "13px",
    },
    statsGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
        gap: "18px",
        marginBottom: "25px",
    },
    statCard: {
        background: "#171422",
        border: "1px solid #302942",
        borderRadius: "13px",
        padding: "22px",
    },
    statLabel: {
        color: "#9991aa",
        fontSize: "10px",
        letterSpacing: "1.5px",
        fontWeight: "bold",
    },
    statNumber: {
        fontSize: "34px",
        margin: "12px 0",
    },
    statDescription: {
        color: "#918aa3",
        fontSize: "12px",
    },
    contentGrid: {
        display: "grid",
        gridTemplateColumns: "minmax(260px, .85fr) minmax(300px, 1.15fr)",
        gap: "20px",
        alignItems: "start",
    },
    panel: {
        background: "#171422",
        border: "1px solid #302942",
        borderRadius: "13px",
        padding: "23px",
        minWidth: 0,
    },
    panelHeader: {
        marginBottom: "20px",
    },
    panelTitle: {
        fontSize: "20px",
        margin: "0",
    },
    projectForm: {
        display: "flex",
        flexDirection: "column",
        gap: "10px",
    },
    cancelButton: {
        padding: "12px",
        background: "transparent",
        color: "#c4a5fd",
        border: "1px solid #49376a",
        borderRadius: "8px",
        cursor: "pointer",
    },
    successMessage: {
        color: "#86efac",
        fontSize: "13px",
    },
    searchInput: {
        width: "100%",
        boxSizing: "border-box",
        padding: "13px",
        borderRadius: "8px",
        border: "1px solid #39334b",
        background: "#0e0c18",
        color: "#fff",
        marginBottom: "15px",
        fontSize: "13px",
    },
    projectList: {
        display: "flex",
        flexDirection: "column",
        gap: "12px",
    },
    projectCard: {
        background: "#100e19",
        border: "1px solid #302942",
        borderRadius: "10px",
        padding: "16px",
    },
    projectImage: {
        width: "100%",
        height: "180px",
        objectFit: "cover",
        borderRadius: "8px",
        marginBottom: "14px",
        display: "block",
    },
    projectInfo: {
        minWidth: 0,
    },
    projectTitle: {
        fontSize: "16px",
        margin: "0 0 9px",
    },
    categoryTag: {
        display: "inline-block",
        color: "#c4a5fd",
        background: "#302044",
        borderRadius: "20px",
        padding: "5px 9px",
        fontSize: "10px",
    },
    projectDescription: {
        color: "#aaa3bd",
        fontSize: "12px",
        lineHeight: 1.6,
    },
    projectUrl: {
        color: "#a78bfa",
        fontSize: "12px",
        textDecoration: "none",
    },
    actionButtons: {
        display: "flex",
        gap: "8px",
        marginTop: "14px",
    },
    editButton: {
        background: "#302044",
        border: "1px solid #62458a",
        color: "#d8c4ff",
        padding: "8px 14px",
        borderRadius: "6px",
        cursor: "pointer",
    },
    deleteButton: {
        background: "#321b27",
        border: "1px solid #693447",
        color: "#ff9ba9",
        padding: "8px 14px",
        borderRadius: "6px",
        cursor: "pointer",
    },
    emptyState: {
        textAlign: "center",
        padding: "35px 10px",
        color: "#aaa3bd",
        fontSize: "14px",
    },
};
