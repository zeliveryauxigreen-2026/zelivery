export const validators = {
  email: (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),

  phone: (v: string) => /^\d{10,11}$/.test(v.replace(/\D/g, '')),

  cpf: (cpf: string): boolean => {
    cpf = cpf.replace(/\D/g, '');
    if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
    
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += parseInt(cpf[i]) * (10 - i);
    let d = 11 - (sum % 11);
    if (d > 9) d = 0;
    if (d !== parseInt(cpf[9])) return false;
    
    sum = 0;
    for (let i = 0; i < 10; i++) sum += parseInt(cpf[i]) * (11 - i);
    d = 11 - (sum % 11);
    if (d > 9) d = 0;
    return d === parseInt(cpf[10]);
  },

  password: (v: string) => v.length >= 6,

  passwordStrength: (v: string) => {
    const hasUpper = /[A-Z]/.test(v);
    const hasLower = /[a-z]/.test(v);
    const hasNumber = /\d/.test(v);
    const hasSpecial = /[!@#$%^&*]/.test(v);
    const length = v.length >= 8;
    
    const score = [hasUpper, hasLower, hasNumber, hasSpecial, length].filter(Boolean).length;
    return score >= 4;
  },

  required: (v: string) => v.trim().length > 0,

  url: (v: string) => {
    try {
      new URL(v);
      return true;
    } catch {
      return false;
    }
  },

  zipCode: (v: string) => /^\d{5}-?\d{3}$/.test(v.replace(/\D/g, '')),
};
