export async function getCurrentUserProfile() {
  try {

    // get token from localstorage 
    const token = localStorage.getItem("token");

    if (!token) return null;

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/auth/me`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!res.ok) return null;

    const data = await res.json();
    return data;
  } catch (err) {
    return null;
  }
}