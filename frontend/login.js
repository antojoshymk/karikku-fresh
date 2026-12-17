document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault(); // 🔑 VERY IMPORTANT

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    const res = await fetch("http://localhost:5000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message);
      return;
    }

    localStorage.setItem('isAuthenticated', 'true');
    localStorage.setItem('userEmail', email);
    alert("Login successful");
    window.location.href = 'index.html';
  } catch (err) {
    alert("Server error");
    console.error(err);
  }
});
