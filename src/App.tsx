import React, { useMemo, useState, useEffect } from "react";
import axios from "axios";
import { Button } from "@mui/material";
import type { Student } from "./features/students/types";
import StudentForm from "./features/students/StudentForm";
import StudentList from "./features/students/StudentList";
import StudentSearchSortFilter from "./features/students/StudentSearchSortFilter";
import Loading from "./component/loading";

const API_URL = "http://localhost:8080/students";

const App: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState<Partial<Student> | undefined>(
    undefined
  );

  // Search / filter / sort state
  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"name" | "age">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const [loading, setLoading] = useState(true);
  // Lấy dữ liệu từ server khi load
  useEffect(() => {
    setLoading(true);
    setTimeout(() => {
      axios
        .get<Student[]>(API_URL)
        .then((res) => setStudents(res.data))
        .catch((err) => console.error("Lỗi khi fetch dữ liệu:", err))
        .finally(() => setLoading(false));
    }, 2000);
    
  }, []);

  const grades = useMemo(() => {
    return Array.from(new Set(students.map((s) => s.grade))).sort();
  }, [students]);

  const handleAddClick = () => {
    setEditing(undefined);
    setOpenForm(true);
  };

  // Thêm hoặc sửa
  const handleSubmit = async (data: {
    id?: string;
    name: string;
    age: number;
    grade: string;
  }) => {
    try {
      if (data.id) {
        // update
        const res = await axios.put<Student>(`${API_URL}/${data.id}`, data);
        setStudents((prev) =>
          prev.map((p) => (p.id === data.id ? res.data : p))
        );
      } else {
        // create
        const newStudent = { id: Date.now().toString(), ...data };
        const res = await axios.post<Student>(API_URL, newStudent);
        setStudents((prev) => [res.data, ...prev]);
      }
      setOpenForm(false);
    } catch (err) {
      console.error("Lỗi khi lưu dữ liệu:", err);
    }
  };

  // Xoá
  const handleDelete = async (id: string) => {
    if (!confirm("Xác nhận xóa học sinh?")) return;
    try {
      await axios.delete(`${API_URL}/${id}`);
      setStudents((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error("Lỗi khi xóa:", err);
    }
  };

  const handleEdit = (s: Student) => {
    setEditing(s);
    setOpenForm(true);
  };

  const handleClearFilters = () => {
    setSearch("");
    setGradeFilter("all");
    setSortBy("name");
    setSortDir("asc");
  };

  const filteredSorted = useMemo(() => {
    let out = students.slice();

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      out = out.filter((s) => s.name.toLowerCase().includes(q));
    }

    if (gradeFilter !== "all") {
      out = out.filter((s) => s.grade === gradeFilter);
    }

    out.sort((a, b) => {
      if (sortBy === "name") {
        const r = a.name.localeCompare(b.name);
        return sortDir === "asc" ? r : -r;
      } else {
        const r = a.age - b.age;
        return sortDir === "asc" ? r : -r;
      }
    });

    return out;
  }, [students, search, gradeFilter, sortBy, sortDir]);

  return (
    <div className="max-w-4xl mx-auto p-6 bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-bold mb-6">🎓 Student Manager</h1>

      <div className="flex gap-4 mb-4">
        <Button variant="contained" color="primary" onClick={handleAddClick}>
          Add Student
        </Button>
      </div>

      <StudentSearchSortFilter
        search={search}
        gradeFilter={gradeFilter}
        sortBy={sortBy}
        sortDir={sortDir}
        grades={grades}
        onSearchChange={setSearch}
        onGradeChange={setGradeFilter}
        onSortChange={(by, dir) => {
          setSortBy(by);
          setSortDir(dir);
        }}
        onClear={handleClearFilters}
      />

      <div className="mt-6">
        {loading ? (
          <Loading />
        ) : (
          <StudentList
            students={filteredSorted}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}
      </div>

      <StudentForm
        open={openForm}
        initial={editing}
        onClose={() => setOpenForm(false)}
        onSubmit={handleSubmit}
      />
    </div>
  );
};

export default App;
