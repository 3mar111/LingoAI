(function () {
  function getLocalDateStr() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  class ApiError extends Error {
    constructor(code, message, status = 0, details = null) {
      super(message);
      this.code = code;
      this.status = status;
      this.details = details;
    }
  }

  async function apiRequest(path, options = {}) {
    const controller = new AbortController();
    const timeoutMs = options.timeoutMs || 30000;
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const fetchOptions = {
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        },
        signal: controller.signal
      };

      if (options.body !== undefined) {
        fetchOptions.body = JSON.stringify(options.body);
      }

      const res = await fetch(path, fetchOptions);
      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok || (data && data.success === false)) {
        const code = data?.code || `HTTP_${res.status}`;
        const message = data?.message || `Server returned status ${res.status}.`;
        throw new ApiError(code, message, res.status, data?.details || null);
      }

      return data;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      if (err.name === 'AbortError') {
        throw new ApiError('REQUEST_TIMEOUT', 'The request timed out while waiting for the server.', 504);
      }
      throw new ApiError(
        'BACKEND_UNAVAILABLE',
        'Could not reach the LingoAI backend server. Make sure the server is running on http://localhost:3000.',
        0
      );
    } finally {
      clearTimeout(timer);
    }
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 4200);
  }

  function clearEl(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function createEl(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v === undefined || v === null) return;
      if (k === 'className') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else {
        node.setAttribute(k, String(v));
      }
    });
    const list = Array.isArray(children) ? children : [children];
    list.forEach((child) => {
      if (child === null || child === undefined) return;
      if (typeof child === 'string' || typeof child === 'number') {
        node.appendChild(document.createTextNode(String(child)));
      } else {
        node.appendChild(child);
      }
    });
    return node;
  }

  
function formatApiErrorMessage(err) {
  if (!err) return 'An unknown error occurred.';

  switch (err.code) {
    case 'BACKEND_UNAVAILABLE':
      return 'Backend unavailable: The LingoAI server could not be reached. Start it with npm.cmd start.';

    case 'API_KEY_MISSING':
      return 'Ollama is not configured. Make sure Ollama is running.';

    case 'MODEL_NOT_CONFIGURED':
      return 'Ollama model is not configured. Check OLLAMA_MODEL in your .env file.';

    case 'INVALID_API_KEY':
      return 'Ollama authentication failed. Check your Ollama connection.';

    case 'RATE_LIMIT_EXCEEDED':
      return 'The AI service is busy. Please wait and try again.';

    case 'INVALID_MODEL':
      return 'The configured Ollama model was not found. Check the model name with ollama list.';

    default:
      return err.message || 'Request failed.';
  }
}

  window.LingoApi = {
    apiRequest,
    ApiError,
    getLocalDateStr,
    showToast,
    clearEl,
    createEl,
    formatApiErrorMessage
  };
})();
