import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

async function getAdminUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  return profile?.role === "admin" ? user : null;
}

export async function GET() {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const supabaseAdmin = createAdminClient();
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("id, username, full_name, role, jalur_formasi, created_at")
    .order("created_at", { ascending: false });

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ users: data });
}

export async function POST(req: Request) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const { username, password, full_name, role, jalur_formasi } =
    await req.json();

  if (!username || !password || !full_name) {
    return NextResponse.json(
      { error: "Nama, username, dan password wajib diisi" },
      { status: 400 },
    );
  }

  const cleanUsername = String(username).trim().toLowerCase();
  if (!/^[a-z0-9._-]+$/.test(cleanUsername)) {
    return NextResponse.json(
      {
        error:
          "Username hanya boleh huruf kecil, angka, titik, strip, atau underscore (tanpa spasi).",
      },
      { status: 400 },
    );
  }

  const internalEmail = `${cleanUsername}@cpns.local`;
  const supabaseAdmin = createAdminClient();

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: internalEmail,
    password,
    email_confirm: true,
    user_metadata: {
      username: cleanUsername,
      full_name,
      role: role || "user",
      jalur_formasi: jalur_formasi || "umum",
    },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (data.user) {
    await supabaseAdmin.from("profiles").upsert({
      id: data.user.id,
      email: internalEmail,
      username: cleanUsername,
      full_name,
      role: role || "user",
      jalur_formasi: jalur_formasi || "umum",
    });
  }

  return NextResponse.json({ user: data.user }, { status: 201 });
}

export async function DELETE(req: Request) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("id");

  if (!userId) {
    return NextResponse.json(
      { error: "ID user tidak ditemukan" },
      { status: 400 },
    );
  }

  if (userId === admin.id) {
    return NextResponse.json(
      { error: "Tidak bisa menghapus akun admin yang sedang dipakai login." },
      { status: 400 },
    );
  }

  const supabaseAdmin = createAdminClient();
  const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
