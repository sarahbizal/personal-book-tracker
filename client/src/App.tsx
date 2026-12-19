import { Routes, Route } from "react-router";
import BookDetailPage from "./pages/BookDetailPage";
import BooksMainPage from "./pages/BooksMainPage";
import BookTubePage from "./pages/BookTubePage";
import LoginPage from "./pages/LoginPage";
import SeriesPage from "./pages/SeriesPage";

function App() {
  return (
    <Routes>
      <Route path="/">
        <Route index element={<BooksMainPage />} />
        <Route path="/books/:id" element={<BookDetailPage />} />
        <Route path="/series/:id" element={<SeriesPage />} />
        <Route path="/booktube" element={<BookTubePage />} />
        <Route path="/login" element={<LoginPage />} />
      </Route>
    </Routes>
  );
}

export default App;
