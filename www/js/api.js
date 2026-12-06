class ApiService {
  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
  }

  async request(path, options = {}) {
    const config = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    };

    const response = await fetch(`${this.baseUrl}${path}`, config);
    const responseText = await response.text();

    let data = null;
    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch {
        data = responseText;
      }
    }

    if (!response.ok) {
      const message = typeof data === 'string'
        ? data
        : (data?.message || data?.error || `Error HTTP ${response.status}`);
      throw new Error(message);
    }

    return data;
  }

  // CATEGORÍAS
  getCategories() {
    return this.request('/categories');
  }

  getCategory(id) {
    return this.request(`/categories/${encodeURIComponent(id)}`);
  }

  createCategory(category) {
    return this.request('/categories', {
      method: 'POST',
      body: JSON.stringify(category)
    });
  }

  deleteCategory(id) {
    return this.request(`/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  }

  // SITIOS
  getSites() {
    return this.request('/sites');
  }

  getSite(id) {
    return this.request(`/sites/${encodeURIComponent(id)}`);
  }

  createSite(categoryId, site) {
    return this.request(`/categories/${encodeURIComponent(categoryId)}`, {
      method: 'POST',
      body: JSON.stringify(site)
    });
  }

  updateSite(id, site) {
    return this.request(`/sites/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(site)
    });
  }

  deleteSite(id) {
    return this.request(`/sites/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  }
}

// Permitimos que los otros archivos JavaScript utilicen la clase.
window.ApiService = ApiService;