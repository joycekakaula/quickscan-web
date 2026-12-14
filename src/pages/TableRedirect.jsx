import { Navigate, useParams } from "react-router-dom";
import { cleanRoom, saveRoomNumber } from "../utils/room";

// A table's QR code opens /table/5: remember the number, then open the menu
export default function TableRedirect() {
  const { number } = useParams();
  saveRoomNumber(cleanRoom(number));
  return <Navigate to="/menu" replace />;
}