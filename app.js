// Reminder app - minimal but functional
const form = document.getElementById('reminder-form');
const titleInput = document.getElementById('title');
const datetimeInput = document.getElementById('datetime');
const listEl = document.getElementById('list');
const alarmAudio = document.getElementById('alarm-audio');
const clearTriggeredBtn = document.getElementById('clear-triggered');
const clearAllBtn = document.getElementById('clear-all');
const repeatCheckbox = document.getElementById('repeat');

let reminders = JSON.parse(localStorage.getItem('reminders') || '[]');

if ('Notification' in window) {
  if (Notification.permission === 'default') Notification.requestPermission().catch(()=>{});
}

// Utility
function save() {
  localStorage.setItem('reminders', JSON.stringify(reminders));
  render();
}

function render() {
  listEl.innerHTML = '';
  if (reminders.length === 0) {
    listEl.innerHTML = '<li style="color:#9fb4c6">No reminders</li>';
    return;
  }
  reminders.forEach((r, idx) => {
    const li = document.createElement('li');
    li.className = 'reminder-item' + (r.triggered ? ' triggered' : '');
    li.innerHTML = `
      <div>
        <div><strong>${escapeHtml(r.title)}</strong></div>
        <div class="meta">${new Date(r.time).toLocaleString()}</div>
      </div>
      <div class="actions">
        <button data-action="delete" data-id="${idx}">Delete</button>
        <button data-action="toggle" data-id="${idx}">${r.enabled ? 'Disable' : 'Enable'}</button>
      </div>
    `;
    listEl.appendChild(li);
  });
}


function escapeHtml(s = '') {
  return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

form.addEventListener('submit', e => {
  e.preventDefault();
  const title = titleInput.value.trim();
  const datetime = datetimeInput.value;
  const repeat = repeatCheckbox.checked;
  if (!title || !datetime) return alert('Enter title and date/time.');
  const time = new Date(datetime).getTime();
  if (isNaN(time)) return alert('Invalid date/time');
  if (time < Date.now()) {
    if (!confirm('The time is in the past. Add anyway?')) return;
  }
  const reminder = { title, time, enabled: true, triggered: false, repeatDaily: repeat, id: Date.now() + Math.random() };
  reminders.push(reminder);
  save();
  form.reset();
});

listEl.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const action = btn.dataset.action;
  const id = Number(btn.dataset.id);
  if (action === 'delete') {
    reminders.splice(id, 1);
  } else if (action === 'toggle') {
    reminders[id].enabled = !reminders[id].enabled;
    reminders[id].triggered = false;
  }
  save();
});

clearTriggeredBtn.addEventListener('click', () => {
  reminders = reminders.filter(r => !r.triggered);
  save();
});

clearAllBtn.addEventListener('click', () => {
  if (!confirm('Clear all reminders?')) return;
  reminders = [];
  save();
});


setInterval(() => {
  const now = Date.now();
  reminders.forEach((r) => {
    if (!r.enabled) return;
    if (r.triggered && !r.repeatDaily) return;
  
    if (r.repeatDaily) {
      const target = new Date(r.time);
      const todayTarget = new Date();
      todayTarget.setHours(target.getHours(), target.getMinutes(), target.getSeconds(), 0);

      if (!r.lastTriggeredAt && Math.abs(now - todayTarget.getTime()) < 1000) {
        triggerReminder(r);
        r.lastTriggeredAt = new Date().toDateString(); 
      } else {
    
        if (r.lastTriggeredAt && r.lastTriggeredAt !== new Date().toDateString()) r.lastTriggeredAt = null;
      }
    } else {
      if (!r.triggered && now >= r.time) {
        triggerReminder(r);
     
        r.triggered = true;
        if (!r.repeatDaily) r.enabled = false;
      }
    }
  });
  save(); 
}, 1000);

function triggerReminder(r) {

  try { alarmAudio.currentTime = 0; alarmAudio.play().catch(()=>{}); } catch(e){}
  // Browser Notification
  if ('Notification' in window && Notification.permission === 'granted') {
    const n = new Notification(r.title || 'Reminder', { body: new Date(r.time).toLocaleString() });
    n.onclick = () => window.focus();
  } else {
  
    alert('Reminder: ' + (r.title || 'Untitled'));
  }
}


render();
