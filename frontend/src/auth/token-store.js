// Kept only so session cleanup also removes tokens stored by older versions.
const KEY = "accessToken";
const USER_ID_KEY = "userId";

export const getUserId = () => {
  try {
    return sessionStorage.getItem(USER_ID_KEY);
  } catch {
    return null;
  }
};

export const setUserId = (id) => {
  try {
    sessionStorage.setItem(USER_ID_KEY, String(id));
  } catch {
    // storage unavailable; id just won't persist
  }
};

export const clearAccessToken = () => {
  try {
    sessionStorage.removeItem(KEY);
    sessionStorage.removeItem(USER_ID_KEY);
  } catch {
    // storage unavailable; nothing to clear
  }
};
