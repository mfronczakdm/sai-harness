// Line icons, drawn in code (decoration is code, not content).
type P = { size?: number };
const base = (size = 22) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });

export const IconRoute = ({ size }: P) => (<svg {...base(size)}><circle cx="6" cy="19" r="2" /><circle cx="18" cy="5" r="2" /><path d="M8 19h8.5a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7H16" /></svg>);
export const IconBell = ({ size }: P) => (<svg {...base(size)}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>);
export const IconBook = ({ size }: P) => (<svg {...base(size)}><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" /></svg>);
export const IconSpark = ({ size }: P) => (<svg {...base(size)}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /><path d="M19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8z" /></svg>);
export const IconPhone = ({ size }: P) => (<svg {...base(size)}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></svg>);
export const IconChat = ({ size }: P) => (<svg {...base(size)}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>);
export const IconNav = ({ size }: P) => (<svg {...base(size)}><path d="M3 11l19-9-9 19-2-8z" /></svg>);
export const IconCamera = ({ size }: P) => (<svg {...base(size)}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>);
export const IconAlert = ({ size }: P) => (<svg {...base(size)}><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /><path d="M12 9v4M12 17h.01" /></svg>);
export const IconBack = ({ size }: P) => (<svg {...base(size ?? 18)}><path d="M15 18l-6-6 6-6" /></svg>);
export const IconTank = ({ size }: P) => (<svg {...base(size)}><rect x="6" y="2" width="12" height="18" rx="3" /><path d="M9 22h6M10 7h4M12 13v3" /><circle cx="12" cy="13" r="1" /></svg>);
export const IconCheck = ({ size }: P) => (<svg {...base(size)}><path d="M20 6L9 17l-5-5" /></svg>);
export const IconTruck = ({ size }: P) => (<svg {...base(size)}><path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" /></svg>);
export const IconSend = ({ size }: P) => (<svg {...base(size)}><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" /></svg>);
