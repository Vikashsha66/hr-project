document.addEventListener('DOMContentLoaded', () => {
  const sidebar = document.getElementById('sidebar');
  document.getElementById('sidebarToggle')?.addEventListener('click', () => sidebar?.classList.toggle('show'));

  document.querySelectorAll('.confirm-delete').forEach((form) => {
    form.addEventListener('submit', (event) => {
      if (!window.confirm('Delete this record permanently?')) event.preventDefault();
    });
  });

  const fileInput = document.getElementById('resumes');
  const fileList = document.getElementById('fileList');
  fileInput?.addEventListener('change', () => {
    const files = [...fileInput.files];
    fileList.textContent = files.length ? `${files.length} file(s): ${files.map((file) => file.name).join(', ')}` : '';
  });
});
