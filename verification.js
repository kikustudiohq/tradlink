const path = `${user.id}/id-${Date.now()}.jpg`;
const { error } = await SB.storage
  .from('id-documents').upload(path, file);

if (!error) {
  await SB.from('verifications')
    .insert({ user_id: user.id, document_path: path });
}
async function submitId(file) {
  // 1. Find out who is logged in
  const { data: { user } } = await SB.auth.getUser();
  if (!user) return { error: 'Please log in first' };

  // 2. Upload the picture into the private id-documents bucket
  const path = user.id + '/id-' + Date.now() + '.jpg';
  const { error: uploadError } = await SB.storage
    .from('id-documents')
    .upload(path, file);
  if (uploadError) return { error: uploadError.message };

  // 3. Add a row to the verifications table saying "pending"
  const { error: dbError } = await SB.from('verifications')
   
    .insert({ user_id: user.id, document_path: path });
  if (dbError) return { error: dbError.message };

  return { success: true };
}
