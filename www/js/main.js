const api = new window.ApiService();

const categoryList = document.getElementById('category-list');
const categorySearch = document.getElementById('category-search');
const categoryForm = document.getElementById('category-form');
const categoryNameInput = document.getElementById('category-name');
const categoryIconInput = document.getElementById('category-icon');
const categoryNameError = document.getElementById('category-name-error');

const selectedCategoryTitle = document.getElementById('selected-category-title');
const selectedCategorySubtitle = document.getElementById('selected-category-subtitle');
const addSiteButton = document.getElementById('add-site-button');
const sitesSearch = document.getElementById('sites-search');
const sitesTableBody = document.getElementById('sites-table-body');
const sitesTableWrap = document.getElementById('sites-table-wrap');
const sitesEmpty = document.getElementById('sites-empty');
const siteCount = document.getElementById('site-count');
const notice = document.getElementById('notice');

let categories = [];
let selectedCategoryId = null;
let currentSites = [];

function showNotice(message, type = 'success') {
  notice.textContent = message;
  notice.className = `notice ${type}`;
}

function clearNotice() {
  notice.textContent = '';
  notice.className = 'notice';
}

function validateCategoryName() {
  const value = categoryNameInput.value.trim();
  let message = '';

  if (!value) {
    message = 'El nombre de la categoría es obligatorio.';
  } else if (value.length < 2) {
    message = 'Escribe al menos 2 caracteres.';
  } else if (value.length > 40) {
    message = 'El nombre no puede superar los 40 caracteres.';
  }

  categoryNameInput.classList.toggle('invalid', Boolean(message));
  categoryNameError.textContent = message;
  return message === '';
}

categoryNameInput.addEventListener('blur', validateCategoryName);
categoryNameInput.addEventListener('input', () => {
  if (categoryNameInput.classList.contains('invalid')) {
    validateCategoryName();
  }
});

function renderCategories() {
  categoryList.replaceChildren();

  const search = categorySearch.value.trim().toLowerCase();
  const visibleCategories = categories.filter(category =>
    (category.name || '').toLowerCase().includes(search)
  );

  if (visibleCategories.length === 0) {
    const item = document.createElement('li');
    item.className = 'muted';
    item.textContent = categories.length === 0
      ? 'Todavía no hay categorías.'
      : 'No hay categorías que coincidan.';
    categoryList.appendChild(item);
    return;
  }

  visibleCategories.forEach(category => {
    const item = document.createElement('li');
    item.className = 'category-row';

    const selectButton = document.createElement('button');
    selectButton.type = 'button';
    selectButton.className = 'category-select';
    selectButton.textContent = `${category.icon || '🔐'}  ${category.name}`;
    selectButton.classList.toggle(
      'active',
      String(category.id) === String(selectedCategoryId)
    );
    selectButton.addEventListener('click', () => selectCategory(category.id));

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'category-delete';
    deleteButton.textContent = '✕';
    deleteButton.title = `Eliminar ${category.name}`;
    deleteButton.setAttribute('aria-label', `Eliminar categoría ${category.name}`);
    deleteButton.addEventListener('click', () => deleteCategory(category));

    item.append(selectButton, deleteButton);
    categoryList.appendChild(item);
  });
}

function renderSites() {
  sitesTableBody.replaceChildren();

  const search = sitesSearch.value.trim().toLowerCase();
  const visibleSites = currentSites.filter(site => {
    const searchableText = [site.name, site.url, site.user]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return searchableText.includes(search);
  });

  siteCount.textContent = `${visibleSites.length} sitio${visibleSites.length === 1 ? '' : 's'}`;

  if (!selectedCategoryId) {
    sitesTableWrap.hidden = true;
    sitesEmpty.hidden = false;
    sitesEmpty.querySelector('h2').textContent = 'Selecciona una categoría';
    sitesEmpty.querySelector('p').textContent = 'Elige una categoría de la columna izquierda.';
    return;
  }

  if (visibleSites.length === 0) {
    sitesTableWrap.hidden = true;
    sitesEmpty.hidden = false;
    sitesEmpty.querySelector('h2').textContent = currentSites.length === 0
      ? 'Esta categoría todavía está vacía'
      : 'No se han encontrado sitios';
    sitesEmpty.querySelector('p').textContent = currentSites.length === 0
      ? 'Pulsa «Añadir sitio» para guardar la primera credencial.'
      : 'Prueba con otro término de búsqueda.';
    return;
  }

  sitesEmpty.hidden = true;
  sitesTableWrap.hidden = false;

  visibleSites.forEach(site => {
    const row = document.createElement('tr');

    const nameCell = document.createElement('td');
    const nameText = document.createElement('span');
    nameText.className = 'site-name';
    nameText.textContent = site.name || 'Sin nombre';
    nameCell.appendChild(nameText);

    const userCell = document.createElement('td');
    userCell.textContent = site.user || '—';

    const dateCell = document.createElement('td');
    dateCell.textContent = site.createdAt
      ? new Date(site.createdAt).toLocaleDateString('es-ES')
      : '—';

    const openCell = document.createElement('td');
    const safeUrl = normalizeUrl(site.url);
    if (safeUrl) {
      const link = document.createElement('a');
      link.className = 'site-link';
      link.href = safeUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Abrir ↗';
      openCell.appendChild(link);
    } else {
      openCell.textContent = '—';
    }

    const actionsCell = document.createElement('td');
    const actions = document.createElement('div');
    actions.className = 'site-actions';

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'small-action';
    editButton.textContent = 'Editar';
    editButton.addEventListener('click', () => editSite(site.id));

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'small-action delete';
    deleteButton.textContent = 'Eliminar';
    deleteButton.addEventListener('click', () => deleteSite(site));

    actions.append(editButton, deleteButton);
    actionsCell.appendChild(actions);
    row.append(nameCell, userCell, dateCell, openCell, actionsCell);
    sitesTableBody.appendChild(row);
  });
}

function normalizeUrl(value) {
  if (!value || !value.trim()) return null;
  const candidate = /^https?:\/\//i.test(value)
    ? value.trim()
    : `https://${value.trim()}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

async function selectCategory(id) {
  clearNotice();
  try {
    const category = await api.getCategory(id);
    selectedCategoryId = category.id;
    currentSites = category.sites || [];

    selectedCategoryTitle.textContent = `${category.icon || '🔐'} ${category.name}`;
    selectedCategorySubtitle.textContent = `${currentSites.length} sitio(s) guardado(s) en esta categoría.`;
    addSiteButton.disabled = false;
    sitesSearch.disabled = false;
    renderCategories();
    renderSites();
  } catch (error) {
    console.error(error);
    showNotice(`No se pudo cargar la categoría: ${error.message}`, 'error');
  }
}

async function reloadCategories(preferredId = null) {
  categories = await api.getCategories();
  renderCategories();

  const preferred = categories.find(category =>
    String(category.id) === String(preferredId)
  );
  const categoryToSelect = preferred || categories[0];

  if (categoryToSelect) {
    await selectCategory(categoryToSelect.id);
  } else {
    selectedCategoryId = null;
    currentSites = [];
    selectedCategoryTitle.textContent = 'Selecciona una categoría';
    selectedCategorySubtitle.textContent = 'Crea una categoría para empezar.';
    addSiteButton.disabled = true;
    sitesSearch.disabled = true;
    renderCategories();
    renderSites();
  }
}

async function deleteCategory(category) {
  const confirmed = window.confirm(
    `¿Seguro que quieres eliminar la categoría «${category.name}»? También se eliminarán sus sitios asociados.`
  );
  if (!confirmed) return;

  try {
    await api.deleteCategory(category.id);
    await reloadCategories();
    showNotice('Categoría eliminada correctamente.');
  } catch (error) {
    console.error(error);
    showNotice(`No se pudo eliminar la categoría: ${error.message}`, 'error');
  }
}

async function deleteSite(site) {
  const confirmed = window.confirm(`¿Eliminar el sitio «${site.name}»?`);
  if (!confirmed) return;

  try {
    await api.deleteSite(site.id);
    await selectCategory(selectedCategoryId);
    showNotice('Sitio eliminado correctamente.');
  } catch (error) {
    console.error(error);
    showNotice(`No se pudo eliminar el sitio: ${error.message}`, 'error');
  }
}

function editSite(id) {
  const url = `form.html?categoryId=${encodeURIComponent(selectedCategoryId)}&id=${encodeURIComponent(id)}`;
  window.location.href = url;
}

categoryForm.addEventListener('submit', async event => {
  event.preventDefault();
  clearNotice();

  if (!validateCategoryName()) {
    categoryNameInput.focus();
    return;
  }

  try {
    const createdCategory = await api.createCategory({
      name: categoryNameInput.value.trim(),
      icon: categoryIconInput.value
    });

    categoryForm.reset();
    categoryNameInput.classList.remove('invalid');
    categoryNameError.textContent = '';
    await reloadCategories(createdCategory.id);
    showNotice('Categoría creada correctamente.');
  } catch (error) {
    console.error(error);
    showNotice(`No se pudo crear la categoría: ${error.message}`, 'error');
  }
});

categorySearch.addEventListener('input', renderCategories);
sitesSearch.addEventListener('input', renderSites);

addSiteButton.addEventListener('click', () => {
  if (!selectedCategoryId) return;
  window.location.href = `form.html?categoryId=${encodeURIComponent(selectedCategoryId)}`;
});

async function init() {
  try {
    const params = new URLSearchParams(window.location.search);
    const requestedCategoryId = params.get('categoryId');
    await reloadCategories(requestedCategoryId);
  } catch (error) {
    console.error(error);
    showNotice(`No se pudieron cargar las categorías. Comprueba que el backend está activo. ${error.message}`, 'error');
    categoryList.textContent = 'Error al conectar con el servidor.';
  }
}

init();