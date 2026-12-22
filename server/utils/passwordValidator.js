const validatePassword = (password) => {
  if (typeof password !== "string" || !password) {
    return {
      valid: false,
      message: "Password is required.",
    };
  }

  if (password.length < 8 || password.length > 128) {
    return {
      valid: false,
      message: "Password must contain 8-128 characters.",
    };
  }

  if (!/[A-Z]/.test(password)) {
    return {
      valid: false,
      message: "Include at least one uppercase letter.",
    };
  }

  if (!/[a-z]/.test(password)) {
    return {
      valid: false,
      message: "Include at least one lowercase letter.",
    };
  }

  if (!/[0-9]/.test(password)) {
    return {
      valid: false,
      message: "Include at least one number.",
    };
  }

  if (!/[^A-Za-z0-9]/.test(password)) {
    return {
      valid: false,
      message: "Include at least one special character.",
    };
  }

  return {
    valid: true,
    message: "Password is strong.",
  };
};

module.exports = validatePassword;