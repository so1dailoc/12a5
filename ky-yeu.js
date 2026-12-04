"use strict";

const { gallery2, teachers, schedule } = window.REUNION_DATA;
const photoGrid = document.querySelector("#photo-grid");
const filters = document.querySelector("#gallery-filters");
const showAll = document.querySelector("#show-all");
const photoStatus = document.querySelector("#photo-status");
const viewer = document.querySelector("#photo-viewer");
const viewerImage = document.querySelector("#viewer-image");
const viewerCaption = document.querySelector("#viewer-caption");
const previousPhoto = document.querySelector("#photo-prev");
const nextPhoto = document.querySelector("#photo-next");

const featuredPaths = [
  "images/cuoinam12.jpg", "images/ht1.jpg", "images/11.jpg",
  "images/lop3.jpg", "images/kn9.jpg", "images/kn10.jpg"
];
const photos = [
  ...featuredPaths.map(path => gallery2.find(photo => photo.url === path)).filter(Boolean),
  ...gallery2.filter(photo => !featuredPaths.includes(photo.url))
];
const featuredPhoto = photos.find(photo => photo.url === "images/cuoinam12.jpg");
const pageSize = 6;
let era = "all";
let visibleCount = pageSize;
let displayedPhotos = [];
let viewerPhotos = [];
let viewerIndex = 0;
let opener;

function element(tag, text) {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  return item;
}

function photoCard(photo, index) {
  const figure = element("figure");
  const link = element("a");
  link.href = photo.url;
  link.dataset.photo = index;
  const image = element("img");
  image.src = photo.url;
  image.alt = photo.caption;
  image.loading = "lazy";
  image.decoding = "async";
  const caption = element("figcaption", photo.caption);
  caption.append(element("small", photo.date));
  link.append(image);
  figure.append(link, caption);
  return figure;
}

function renderGallery(announce = false, append = false) {
  const selection = photos.filter(photo => {
    const year = Number(photo.date.slice(-4));
    return era === "all" || (era === "school" ? year <= 2006 : year > 2006);
  });
  const start = append ? displayedPhotos.length : 0;
  displayedPhotos = selection.slice(0, visibleCount);
  const cards = displayedPhotos.slice(start).map((photo, index) => photoCard(photo, start + index));
  if (append) photoGrid.append(...cards);
  else photoGrid.replaceChildren(...cards);
  showAll.hidden = displayedPhotos.length >= selection.length;
  if (announce) photoStatus.textContent = `Đang hiển thị ${displayedPhotos.length} trên ${selection.length} ảnh.`;
  if (append) cards[0]?.querySelector("a").focus();
}

function updateViewer() {
  const photo = viewerPhotos[viewerIndex];
  viewerImage.src = photo.url;
  viewerImage.alt = photo.caption;
  viewerCaption.textContent = `${photo.caption} · ${photo.date} · ${viewerIndex + 1}/${viewerPhotos.length}`;
}

function openViewer(event, collection, index, link) {
  if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  opener = link;
  viewerPhotos = collection;
  viewerIndex = index;
  previousPhoto.disabled = nextPhoto.disabled = collection.length < 2;
  updateViewer();
  viewer.showModal();
}

function stepViewer(step) {
  viewerIndex = (viewerIndex + step + viewerPhotos.length) % viewerPhotos.length;
  updateViewer();
}

filters.addEventListener("click", event => {
  const button = event.target.closest("[data-era]");
  if (!button || era === button.dataset.era) return;
  era = button.dataset.era;
  visibleCount = pageSize;
  for (const filter of filters.querySelectorAll("button")) {
    filter.setAttribute("aria-pressed", String(filter === button));
  }
  renderGallery(true);
});

showAll.addEventListener("click", () => {
  visibleCount += pageSize;
  renderGallery(true, true);
});

photoGrid.addEventListener("click", event => {
  const link = event.target.closest("[data-photo]");
  if (link) openViewer(event, displayedPhotos, Number(link.dataset.photo), link);
});

const featuredLink = document.querySelector("[data-featured]");
if (featuredPhoto) {
  featuredLink.addEventListener("click", event => openViewer(event, photos, photos.indexOf(featuredPhoto), featuredLink));
}

viewer.querySelector(".viewer-close").addEventListener("click", () => viewer.close());
previousPhoto.addEventListener("click", () => stepViewer(-1));
nextPhoto.addEventListener("click", () => stepViewer(1));
viewer.addEventListener("click", event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    stepViewer(event.key === "ArrowLeft" ? -1 : 1);
  }
});
viewer.addEventListener("close", () => opener?.focus());

renderGallery();
filters.hidden = false;

const teacherGrid = document.querySelector("#teacher-grid");
for (const teacher of teachers) {
  const card = element("article");
  card.className = "teacher-card";
  const portrait = element("img");
  portrait.src = teacher.image;
  portrait.alt = "";
  portrait.loading = "lazy";
  const details = element("div");
  details.append(element("h3", teacher.name), element("small", `${teacher.role} · ${teacher.years}`));
  card.append(portrait, details);
  teacherGrid.append(card);
}

const programList = document.querySelector("#program-list");
const programExtra = document.querySelector("#program-extra");
const programMore = document.querySelector("#program-more");
for (const [index, entry] of schedule.entries()) {
  const item = element("li");
  const details = element("div");
  details.append(element("strong", entry.title), element("p", entry.desc));
  item.append(element("span", entry.time), details);
  (index < 4 ? programList : programExtra).append(item);
}
programMore.hidden = schedule.length <= 4;
