// Toda la participación ocurre en el repositorio de FloRast: aquí solo se arman enlaces, no se lee ni se guarda nada.
export const REPO = 'https://github.com/Felipe-Flores-creator/FloRast';

const PLANTILLAS = {
  resultado: { es: ['Resultado', 'Qué hice y con qué datos:\n\nQué obtuve (arrastra aquí tus imágenes):\n\nQué no salió bien:\n'], en: ['Result', 'What I did and with what data:\n\nWhat I got (drag your images here):\n\nWhat went wrong:\n'] },
  duda: { es: ['Duda', 'Qué intento hacer:\n\nDónde me quedé:\n\nCódigo que probé:\n```python\n\n```\n'], en: ['Question', 'What I am trying to do:\n\nWhere I got stuck:\n\nCode I tried:\n```python\n\n```\n'] },
  bug: { es: ['Bug', 'Qué hice:\n\nQué esperaba:\n\nQué pasó (mensaje completo del error):\n```\n\n```\n\nVersión de FloRast, Python y Windows:\n'], en: ['Bug', 'What I did:\n\nWhat I expected:\n\nWhat happened (full error message):\n```\n\n```\n\nFloRast, Python and Windows versions:\n'] },
  discusion: { es: ['Discusión', 'Qué quiero discutir:\n\nPor qué importa:\n'], en: ['Discussion', 'What I want to discuss:\n\nWhy it matters:\n'] },
  idea: { es: ['Idea', 'Qué me gustaría que hiciera FloRast:\n\nPara qué lo usaría:\n'], en: ['Idea', 'What I would like FloRast to do:\n\nWhat I would use it for:\n'] },
};

export function enlaceIssue(tipo, idioma = 'es', titulo = '') {
  const [prefijo, cuerpo] = PLANTILLAS[tipo][idioma];
  return `${REPO}/issues/new?${new URLSearchParams({ title: `[${prefijo}] ${titulo}`, body: cuerpo })}`;
}
