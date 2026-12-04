const path = `${user.id}/id-${Date.now()}.jpg`;
const { error } = await supabase.storage
  .from('id-documents').upload(path, file);

if (!error) {
  await supabase.from('verifications')
    .insert({ user_id: user.id, document_path: path });
}
