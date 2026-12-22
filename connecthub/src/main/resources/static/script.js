const {useState, useEffect, useRef} = React;
const html = htm.bind(React.createElement);
const get = url => fetch(url).then(r => r.json());
const chatOf = (m, me) => m.recipient == null ? null : (m.sender === me ? m.recipient : m.sender);

const Avatar = ({u}) => html`<i className="avatar" style=${u?.photo ? {backgroundImage: `url("${u.photo}")`} : null}>
  ${u?.photo ? '' : (u?.name ?? 'T')[0].toUpperCase()}</i>`;

function Profile({user, mine, onClose, onSaved}) {
  const ref = useRef();
  const [form, setForm] = useState({name: user.name, about: user.about, photo: user.photo});
  const [note, setNote] = useState('');
  useEffect(() => { ref.current.showModal(); }, []);
  const set = key => e => setForm({...form, [key]: e.target.value});
  async function pick(e) {
    try {
      const img = await createImageBitmap(e.target.files[0]);
      const c = document.createElement('canvas'), s = Math.min(img.width, img.height);
      c.width = c.height = 160;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
      setForm({...form, photo: c.toDataURL('image/jpeg', 0.8)});
    } catch { setNote('That file could not be read. Choose a JPG or PNG image.'); }
  }
  async function save() {
    const res = await fetch('/api/profile', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(form)});
    if (!res.ok) return setNote('Profile not saved. Enter a name and try again.');
    onSaved(); onClose();
  }
  return html`<dialog ref=${ref} onClose=${onClose}>
    <div id="bigPhoto"><${Avatar} u=${form}/></div>
    <label>Name<input value=${form.name} onChange=${set('name')} readOnly=${!mine} maxLength="40"/></label>
    <label>About<input value=${form.about} onChange=${set('about')} readOnly=${!mine} maxLength="140"/></label>
    ${mine && html`<label>Photo<input type="file" accept="image/*" onChange=${pick}/></label>`}
    <p role="status">${note}</p>
    <div><button className="alt" onClick=${onClose}>Close</button> ${mine && html`<button onClick=${save}>Save profile</button>`}</div>
  </dialog>`;
}

function App() {
  const [me, setMe] = useState(null), [users, setUsers] = useState([]);
  const [peer, setPeer] = useState(null), [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState({}), [typing, setTyping] = useState('');
  const [text, setText] = useState(''), [search, setSearch] = useState('');
  const [session, setSession] = useState(0), [online, setOnline] = useState(false);
  const [chatting, setChatting] = useState(false), [shown, setShown] = useState(null);
  const peerRef = useRef(null), client = useRef(), bottom = useRef(), timer = useRef(), lastTyping = useRef(0);
  const refresh = () => get('/api/users').then(setUsers);

  useEffect(() => {
    let poll;
    get('/api/me').then(({username}) => {
      setMe(username); refresh(); poll = setInterval(refresh, 5000);
      const receive = m => {
        const chat = chatOf(m, username);
        if (chat === peerRef.current) { setTyping(''); setMessages(list => [...list, m]); }
        else setUnread(u => ({...u, [chat]: (u[chat] || 0) + 1}));
      };
      const onTyping = t => {
        if (t.sender === username || (t.group ? peerRef.current !== null : peerRef.current !== t.sender)) return;
        setTyping(t.sender); clearTimeout(timer.current); timer.current = setTimeout(() => setTyping(''), 1500);
      };
      const c = new StompJs.Client({
        brokerURL: (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws',
        onConnect: () => {
          const on = (d, fn) => c.subscribe(d, f => fn(JSON.parse(f.body)));
          on('/topic/public', receive); on('/user/queue/messages', receive);
          on('/topic/typing', onTyping); on('/user/queue/typing', onTyping);
          setOnline(true); setSession(s => s + 1);
        },
        onWebSocketClose: () => setOnline(false)
      });
      client.current = c; c.activate();
    });
    return () => { clearInterval(poll); client.current?.deactivate(); };
  }, []);

  useEffect(() => {
    let current = true;
    get('/api/messages' + (peer ? '?with=' + encodeURIComponent(peer) : '')).then(history => {
      if (!current) return;
      setMessages(live => [...history, ...live.filter(m => !history.some(h => h.id === m.id))]);
    });
    return () => { current = false; };
  }, [peer, session]);

  useEffect(() => { bottom.current?.scrollIntoView({behavior: 'smooth'}); }, [messages, typing]);

  function openChat(name) {
    setChatting(true);
    setUnread(u => ({...u, [name]: 0}));
    if (name === peer) return;
    peerRef.current = name; setPeer(name); setMessages([]); setTyping('');
  }
  const publish = (destination, data) => client.current.publish({destination, body: JSON.stringify(data)});
  function send(e) {
    e.preventDefault();
    if (!client.current?.connected || !text.trim()) return;
    publish('/app/send', {recipient: peer, content: text}); setText('');
  }
  function type(e) {
    setText(e.target.value);
    if (client.current?.connected && Date.now() - lastTyping.current > 1000) {
      lastTyping.current = Date.now(); publish('/app/typing', {recipient: peer});
    }
  }
  const self = users.find(u => u.username === me), other = users.find(u => u.username === peer);
  const rows = [{username: null, name: 'Team Chat', about: 'Group chat'}, ...users.filter(u => u.username !== me)]
    .filter(u => u.name.toLowerCase().includes(search.toLowerCase()));

  return html`<div className=${'app' + (chatting ? ' chatting' : '')}>
    <aside>
      <header>
        <button className="chip" onClick=${() => self && setShown(self)}><${Avatar} u=${self}/><span><b>${self?.name}</b><small>My profile</small></span></button>
        <form method="post" action="/logout"><button className="alt">Log out</button></form>
      </header>
      <input id="search" type="search" placeholder="Search people" value=${search} onChange=${e => setSearch(e.target.value)}/>
      <ul id="people">${rows.map((u, i) => html`<li key=${u.username ?? ''} style=${{animationDelay: i * 40 + 'ms'}}>
        <button className=${`chip ${u.username === peer ? 'active' : ''} ${u.online ? 'online' : ''}`}
          data-unread=${unread[u.username] || undefined} onClick=${() => openChat(u.username)}>
          <${Avatar} u=${u}/><span><b>${u.name}</b><small>${u.about || '@' + u.username}</small></span>
        </button></li>`)}</ul>
    </aside>
    <section>
      <header>
        <button id="back" aria-label="Back to chats" onClick=${() => setChatting(false)}>←</button>
        <button className="chip" onClick=${() => other && setShown(other)}><${Avatar} u=${other}/>
          <span><b>${other?.name ?? 'Team Chat'}</b><small>${!online ? 'Connecting...' : other ? (other.online ? 'Online' : 'Offline') : 'Everyone on ConnectHub'}</small></span></button>
      </header>
      <ol id="log" key=${peer ?? ''} aria-live="polite">
        ${messages.map(m => html`<li key=${m.id} className=${m.sender === me ? 'mine' : ''}><b>${m.sender}</b><p>${m.content}</p>
          <time>${new Date(m.sentAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}</time></li>`)}
        ${typing && html`<li className="dots" aria-label=${typing + ' is typing'}><span/><span/><span/></li>`}
        <li ref=${bottom} className="end"/>
      </ol>
      <form id="composer" onSubmit=${send}><input id="text" value=${text} onChange=${type} maxLength="1000" placeholder="Write a message" autoComplete="off"/><button>Send</button></form>
    </section>
    ${shown && html`<${Profile} user=${shown} mine=${shown.username === me} onClose=${() => setShown(null)} onSaved=${refresh}/>`}
  </div>`;
}
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);

