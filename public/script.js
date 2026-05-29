const profileList = document.getElementById('profile-list');
const form = document.getElementById('profile-form');
const messageBox = document.getElementById('form-message');
const startCameraButton = document.getElementById('start-camera');
const capturePhotoButton = document.getElementById('capture-photo');
const stopCameraButton = document.getElementById('stop-camera');
const cameraStream = document.getElementById('camera-stream');
const cameraCanvas = document.getElementById('camera-canvas');
const facePreview = document.getElementById('face-preview');
let streamRef = null;
let capturedImageData = '';

const FIELD_LABELS = {
  name: 'Nome',
  age: 'Idade',
  city: 'Cidade',
  email: 'Email',
  role: 'Função',
  bio: 'Biografia'
};

function renderProfiles(profiles) {
  if (!profileList) return;

  profileList.innerHTML = profiles.length
    ? profiles.map((profile) => {
        const unlocked = profile.unlocked || false;
        const fields = Object.entries(FIELD_LABELS).map(([key, label]) => {
          const isPublic = profile.visibility?.[key] === 'public';
          const isPrivate = profile.visibility?.[key] === 'private';
          let value = profile[key] || '—';

          if (isPrivate && !unlocked) {
            value = '<span class="private-pill">Privado — necessita validação facial</span>';
          }

          return `
            <div class="field-row">
              <span class="field-label">${label}</span>
              <span class="field-value">${value}</span>
            </div>`;
        }).join('');

        const lockLabel = unlocked
          ? '<span class="badge">Reconhecimento facial validado</span>'
          : '<span class="badge">Aguardando validação</span>';

        return `
          <article class="profile-card">
            <h3>${profile.name}</h3>
            <p class="muted">${lockLabel}</p>
            <div class="field-list">${fields}</div>
            <button class="secondary-btn" type="button" data-id="${profile.id}">Validar rosto</button>
          </article>`;
      }).join('')
    : '<p class="muted">Ainda não há perfis registados.</p>';
}

async function loadProfiles() {
  const response = await fetch('/api/profiles');
  const profiles = await response.json();
  renderProfiles(profiles);
}

function loadImageFromDataUrl(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível carregar a imagem para comparar.'));
    img.src = dataUrl;
  });
}

async function compareFaceImages(referenceDataUrl, currentDataUrl) {
  if (!referenceDataUrl || !currentDataUrl) return 0;

  const referenceImage = await loadImageFromDataUrl(referenceDataUrl);
  const currentImage = await loadImageFromDataUrl(currentDataUrl);

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const size = 64;

  canvas.width = size;
  canvas.height = size;

  context.drawImage(referenceImage, 0, 0, size, size);
  const referenceData = context.getImageData(0, 0, size, size).data;

  context.clearRect(0, 0, size, size);
  context.drawImage(currentImage, 0, 0, size, size);
  const currentData = context.getImageData(0, 0, size, size).data;

  let totalDifference = 0;
  for (let i = 0; i < referenceData.length; i += 4) {
    totalDifference +=
      Math.abs(referenceData[i] - currentData[i]) +
      Math.abs(referenceData[i + 1] - currentData[i + 1]) +
      Math.abs(referenceData[i + 2] - currentData[i + 2]);
  }

  const maxDifference = 255 * 3 * (referenceData.length / 4);
  const similarity = 1 - totalDifference / maxDifference;
  return Math.max(0, Math.min(1, similarity));
}

async function startCamera() {
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      messageBox.textContent = 'A câmera não está disponível neste navegador.';
      return;
    }

    streamRef = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    if (cameraStream) {
      cameraStream.srcObject = streamRef;
      cameraStream.play().catch(() => {});
    }

    capturePhotoButton.disabled = false;
    stopCameraButton.disabled = false;
    startCameraButton.disabled = true;
    messageBox.textContent = 'Câmera ligada. Capture a foto para o perfil.';
  } catch (error) {
    messageBox.textContent = 'Não foi possível ligar à câmera.';
  }
}

function stopCamera() {
  streamRef?.getTracks().forEach((track) => track.stop());
  streamRef = null;
  if (cameraStream) cameraStream.srcObject = null;
  capturePhotoButton.disabled = true;
  stopCameraButton.disabled = true;
  startCameraButton.disabled = false;
}

function capturePhoto() {
  if (!cameraStream || !cameraCanvas || !facePreview) return;

  const context = cameraCanvas.getContext('2d');
  cameraCanvas.width = cameraStream.videoWidth || 320;
  cameraCanvas.height = cameraStream.videoHeight || 240;
  context.drawImage(cameraStream, 0, 0, cameraCanvas.width, cameraCanvas.height);
  capturedImageData = cameraCanvas.toDataURL('image/png');
  facePreview.src = capturedImageData;
  facePreview.style.display = 'block';
  messageBox.textContent = 'Foto capturada com sucesso.';
}

startCameraButton?.addEventListener('click', startCamera);
capturePhotoButton?.addEventListener('click', capturePhoto);
stopCameraButton?.addEventListener('click', stopCamera);

form?.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!capturedImageData) {
    messageBox.textContent = 'Primeiro ligue a câmera e capture a foto para adicionar o perfil.';
    return;
  }

  const data = new FormData(form);

  const visibility = {
    name: data.get('visibility-name') || 'public',
    age: data.get('visibility-age') || 'public',
    city: data.get('visibility-city') || 'public',
    email: data.get('visibility-email') || 'private',
    role: data.get('visibility-role') || 'private',
    bio: data.get('visibility-bio') || 'private'
  };

  const response = await fetch('/api/profiles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: data.get('name'),
      age: data.get('age'),
      city: data.get('city'),
      email: data.get('email'),
      role: data.get('role'),
      bio: data.get('bio'),
      imageData: capturedImageData,
      visibility
    })
  });

  const result = await response.json();
  if (!response.ok) {
    messageBox.textContent = result.error || 'Erro ao adicionar perfil.';
    return;
  }

  messageBox.textContent = `Perfil de ${result.name} adicionado com sucesso!`;
  form.reset();
  stopCamera();
  capturedImageData = '';
  facePreview.style.display = 'none';
  await loadProfiles();
});

profileList?.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-id]');
  if (!button) return;

  const profileId = Number(button.dataset.id);
  const response = await fetch('/api/profiles');
  const profiles = await response.json();
  const profile = profiles.find((item) => item.id === profileId);

  if (!profile) return;
  if (!profile.imageData) {
    messageBox.textContent = 'Este perfil não tem uma imagem guardada para comparar.';
    return;
  }

  messageBox.textContent = 'A ligar a câmera para validar o rosto...';
  await startCamera();

  if (!streamRef) return;

  await new Promise((resolve) => setTimeout(resolve, 700));
  capturePhoto();

  const similarity = await compareFaceImages(profile.imageData, capturedImageData);
  stopCamera();

  if (similarity >= 0.82) {
    profile.unlocked = true;
    renderProfiles(profiles);
    messageBox.textContent = `Reconhecimento facial concluído para ${profile.name}. Compatibilidade: ${Math.round(similarity * 100)}%.`;
  } else {
    messageBox.textContent = 'A foto atual não corresponde à imagem guardada neste perfil.';
  }
});

loadProfiles();
