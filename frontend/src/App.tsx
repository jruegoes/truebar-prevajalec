import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import SingleDevice from "./pages/SingleDevice";
import RoomCreate from "./pages/RoomCreate";
import RoomJoin from "./pages/RoomJoin";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/single" element={<SingleDevice />} />
        <Route path="/room/create" element={<RoomCreate />} />
        <Route path="/room/:roomId" element={<RoomJoin />} />
      </Routes>
    </BrowserRouter>
  );
}
