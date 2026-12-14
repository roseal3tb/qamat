import { useState } from "react";
import { useMe } from "@/lib/portal/session";
import { EditProfileDialog } from "./EditProfileDialog";
import { ProfileView } from "./ProfileView";

export function ProfilePage() {
  const me = useMe();
  const [edit, setEdit] = useState(false);
  return (
    <>
      <ProfileView member={me} onEdit={() => setEdit(true)} />
      <EditProfileDialog me={me} open={edit} onOpenChange={setEdit} />
    </>
  );
}
