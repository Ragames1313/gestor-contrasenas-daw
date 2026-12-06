const api = new window.ApiService();

const params = new URLSearchParams(window.location.search);
let categoryId = params.get('categoryId');
const siteId = params.get('id');

const siteForm = document.getElementById('site-form');
const formTitle = document.getElementById('form-title');
const formSubtitle = document.getElementById('form-subtitle');
const formNotice = document.getElementById('form-notice');
const backLink = document.getElementById('back-link');
const cancelButton = document.getElementById('cancel-button');

const nameField = document.getElementById('site-name');
const urlField = document.getElementById('site-url');
const userField = document.getElementById('site-user');
const passwordField = document.getElementById('site-password');
const descriptionField = document.getElementById('site-description');
const generateButton = document.getElementById('generate-password');
const togglePasswordButton = document.getElementById('toggle-password');

const validatedFields = [
  nameField,
  urlField,
  userField,
  passwordField,
  descriptionField
];

function showFormNotice(message, type = 'info') {
  formNotice.textContent = message;
  formNotice.className = `notice ${type}`;
}

function normalizeUrl(value) {
  if (!value || !value.trim()) return '';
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

function validateField(field) {
  const value = field.value.trim();
  const min = Number(field.dataset.minlength || 0);
  const max = Number(field.dataset.maxlength || 0);
  let message = '';

  if (field.required && !value) {
    message = 'Este campo es obligatorio.';
  } else if (value && min && value.length < min) {
    message = `Escribe al menos ${min} caracteres.`;
  } else if (value && max && value.length > max) {
    message = `No puede superar los ${max} caracteres.`;
  } else if (field === urlField && value && normalizeUrl(value) === null) {
    message = 'Introduce una URL válida, por ejemplo https://www.ejemplo.com.';
  }

  const errorElement = document.querySelector(`[data-error-for="${field.id}"]`);
  if (errorElement) errorElement.textContent = message;

  field.classList.toggle('invalid', Boolean(message));
  field.classList.toggle('valid', !message && Boolean(value));
  field.setAttribute('aria-invalid', String(Boolean(message)));
  return message === '';
}

validatedFields.forEach(field => {
  field.addEventListener('blur', () => {
    field.dataset.touched = 'true';
    validateField(field);
  });

  field.addEventListener('input', () => {
    if (field.dataset.touched === 'true') {
      validateField(field);
    }
  });
});

function secureRandomInt(max) {
  const range = 0x100000000;
  const limit = Math.floor(range / max) * max;
  const randomValues = new Uint32Array(1);
  let value;

  do {
    window.crypto.getRandomValues(randomValues);
    value = randomValues[0];
  } while (value >= limit);

  return value % max;
}

function generateSecurePassword(length = 16) {
  const characterSets = [
    'ABCDEFGHJKLMNPQRSTUVWXYZ',
    'abcdefghijkmnopqrstuvwxyz',
    '23456789',
    '!@#$%&*_-?'
  ];
  const allCharacters = characterSets.join('');
  const passwordCharacters = characterSets.map(set =>
    set[secureRandomInt(set.length)]
  );

  while (passwordCharacters.length < length) {
    passwordCharacters.push(
      allCharacters[secureRandomInt(allCharacters.length)]
    );
  }

  // Mezclar los caracteres para que las clases no sigan siempre el mismo orden.
  for (let index = passwordCharacters.length - 1; index > 0; index--) {
    const otherIndex = secureRandomInt(index + 1);
    [passwordCharacters[index], passwordCharacters[otherIndex]] =
      [passwordCharacters[otherIndex], passwordCharacters[index]];
  }

  return passwordCharacters.join('');
}

generateButton.addEventListener('click', () => {
  passwordField.value = generateSecurePassword(16);
  passwordField.dataset.touched = 'true';
  validateField(passwordField);
});

togglePasswordButton.addEventListener('click', () => {
  const shouldShow = passwordField.type === 'password';
  passwordField.type = shouldShow ? 'text' : 'password';
  togglePasswordButton.textContent = shouldShow ? 'Ocultar' : 'Mostrar';
});

function goBack() {
  const destination = categoryId
    ? `index.html?categoryId=${encodeURIComponent(categoryId)}`
    : 'index.html';
  window.location.href = destination;
}

cancelButton.addEventListener('click', goBack);
backLink.addEventListener('click', event => {
  event.preventDefault();
  goBack();
});

async function loadSiteToEdit() {
  const site = await api.getSite(siteId);

  if (!categoryId && site.categoryId) {
    categoryId = String(site.categoryId);
  }

  nameField.value = site.name || '';
  urlField.value = site.url || '';
  userField.value = site.user || '';
  passwordField.value = site.password || '';
  descriptionField.value = site.description || '';

  formTitle.textContent = 'Editar sitio';
  formSubtitle.textContent = 'Modifica los datos y guarda los cambios.';
}

siteForm.addEventListener('submit', async event => {
  event.preventDefault();

  let isFormValid = true;
  validatedFields.forEach(field => {
    field.dataset.touched = 'true';
    if (!validateField(field)) isFormValid = false;
  });

  if (!isFormValid) {
    const firstInvalid = validatedFields.find(field =>
      field.getAttribute('aria-invalid') === 'true'
    );
    if (firstInvalid) firstInvalid.focus();
    showFormNotice('Revisa los campos marcados antes de guardar.', 'error');
    return;
  }

  if (!categoryId) {
    showFormNotice('No se ha indicado la categoría de este sitio.', 'error');
    return;
  }

  const normalizedUrl = normalizeUrl(urlField.value);
  const siteData = {
    name: nameField.value.trim(),
    url: normalizedUrl || '',
    user: userField.value.trim(),
    password: passwordField.value,
    description: descriptionField.value.trim()
  };

  try {
    if (siteId) {
      await api.updateSite(siteId, siteData);
      showFormNotice('Sitio actualizado correctamente.', 'success');
    } else {
      await api.createSite(categoryId, siteData);
      showFormNotice('Sitio creado correctamente.', 'success');
    }

    window.setTimeout(goBack, 500);
  } catch (error) {
    console.error(error);
    showFormNotice(`No se pudo guardar el sitio: ${error.message}`, 'error');
  }
});

async function initForm() {
  backLink.href = categoryId
    ? `index.html?categoryId=${encodeURIComponent(categoryId)}`
    : 'index.html';

  try {
    if (siteId) {
      await loadSiteToEdit();
    } else {
      formTitle.textContent = 'Añadir un sitio';
      formSubtitle.textContent = 'Introduce los datos de la nueva credencial.';
    }

    if (!categoryId) {
      showFormNotice('Falta el identificador de la categoría. Vuelve a la pantalla principal y selecciona una categoría.', 'error');
      siteForm.querySelector('button[type="submit"]').disabled = true;
    }
  } catch (error) {
    console.error(error);
    showFormNotice(`No se pudieron cargar los datos del sitio: ${error.message}`, 'error');
    siteForm.querySelector('button[type="submit"]').disabled = true;
  }
}

initForm();