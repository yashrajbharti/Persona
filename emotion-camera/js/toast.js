/**
 * Toast Notification Utility
 * Implements a clean, stackable, minimalist toast system inspired by Shadcn UI.
 */

class ToastManager {
  constructor() {
    this.container = null;
    this.initContainer();
  }

  initContainer() {
    this.container = document.getElementById("toast-container");
    if (!this.container) {
      this.container = document.createElement("div");
      this.container.id = "toast-container";
      this.container.className = "toast-container";
      document.body.appendChild(this.container);
    }
  }

  /**
   * Shows a toast notification
   * @param {string} message - Notification text
   * @param {string} type - 'happy' | 'sad' | 'angry' | 'surprised' | 'neutral' | 'system'
   * @param {number} duration - Time in ms before toast disappears
   */
  show(message, type = "system", duration = 4000) {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    
    // Icon selection based on emotion type
    let emoji = "ℹ️";
    switch (type) {
      case "happy": emoji = "😊"; break;
      case "sad": emoji = "😢"; break;
      case "angry": emoji = "😠"; break;
      case "surprised": emoji = "😮"; break;
      case "neutral": emoji = "😐"; break;
      case "love": emoji = "🥰"; break;
      case "system": emoji = "⚙️"; break;
    }

    toast.innerHTML = `
      <span class="toast-emoji">${emoji}</span>
      <div class="toast-content">
        <div class="toast-title">${type.charAt(0).toUpperCase() + type.slice(1)}</div>
        <div class="toast-description">${message}</div>
      </div>
      <button class="toast-close" aria-label="Close">&times;</button>
    `;

    // Close button handler
    const closeBtn = toast.querySelector(".toast-close");
    closeBtn.addEventListener("click", () => this.dismiss(toast));

    // Append to container
    this.container.appendChild(toast);

    // Auto-dismiss
    setTimeout(() => {
      this.dismiss(toast);
    }, duration);
  }

  dismiss(toast) {
    if (toast.classList.contains("toast-dismissing")) return;
    toast.classList.add("toast-dismissing");
    
    // Remove after slide-out transition finishes (300ms)
    toast.addEventListener("animationend", () => {
      toast.remove();
    });
  }
}

export const toast = new ToastManager();
