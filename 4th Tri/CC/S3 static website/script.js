function scrollToWonders() {
  document.getElementById("wonders").scrollIntoView({
    behavior: "smooth"
  });
}

// Card click interaction (better UX)
document.querySelectorAll(".card").forEach(card => {
  card.addEventListener("click", () => {
    card.classList.toggle("active");

    const title = card.querySelector("h3").innerText;
    alert("🌍 Exploring: " + title);
  });
});

// Navbar shadow effect
window.addEventListener("scroll", () => {
  const nav = document.querySelector(".navbar");
  nav.style.boxShadow =
    window.scrollY > 50
      ? "0 4px 20px rgba(0,0,0,0.5)"
      : "none";
});

function scrollToSection(id) {
  document.getElementById(id).scrollIntoView({
    behavior: "smooth"
  });
}