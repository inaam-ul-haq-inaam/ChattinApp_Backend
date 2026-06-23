let tasks = [
  { id: 1, title: "React Native" },
  { id: 2, title: "Node js" },
];

exports.getTasks = (req, res) => {
  try {
    res.status(200).json(tasks);
  } catch (error) {
    res.status(500).json({ message: "Error in server" });
  }
};

exports.createTask = (req, res) => {
  try {
    const newTask = {
      id: tasks.length + 1,
      title: req.body.title,
    };

    tasks.push(newTask);

    req.io.emit("newTaskAdded", newTask);

    res.status(201).json(newTask);
  } catch (error) {
    res.status(500).json({ message: "Error in adding" });
  }
};
