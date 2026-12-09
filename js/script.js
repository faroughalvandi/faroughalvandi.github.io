// عکس پروفایل: اگر فایل assets/images/photo.jpg پیدا نشد، حروف اول نام نمایش داده می‌شود
(function () {
  var avatar = document.getElementById("avatar");
  var img = avatar && avatar.querySelector("img");
  function showInitials() {
    if (avatar) avatar.textContent = "ف.ا";
  }
  if (img) {
    img.addEventListener("error", showInitials);
    if (img.complete && img.naturalWidth === 0) showInitials();
  }

  // هایلایت کردن بخش فعال در منوی بالای صفحه هنگام اسکرول
  var links = document.querySelectorAll(".top nav a");
  var map = {};
  links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && map[e.target.id]) {
          links.forEach(function (a) { a.classList.remove("active"); });
          map[e.target.id].classList.add("active");
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    Object.keys(map).forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec && id !== "top") io.observe(sec);
    });
  }

  // دکمه‌ی چاپ: پنجره‌ی چاپ مرورگر باز می‌شود و کاربر می‌تواند «Save as PDF» را انتخاب کند
  var printBtn = document.getElementById("printBtn");
  if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
})();
