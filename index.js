const express = require('express');
const cors = require('cors');
const PORT = process.env.PORT || 3000;

const app = express();
app.use(cors());
app.use(express.json());

app.post('/bfhl', (req, res) => {

    // ✅ Validate input
    if (!req.body || !Array.isArray(req.body.data)) {
        return res.status(400).json({
            error: "Invalid input format"
        });
    }

    const data = req.body.data;
    const regex = /^[A-Z]->[A-Z]$/;

    const validEdges = [];
    const invalid_entries = [];

    // ✅ Step 1: Validate
    data.forEach(item => {
        const trimmed = item.trim();
        if (!regex.test(trimmed) || trimmed[0] === trimmed[3]) {
            invalid_entries.push(item);
        } else {
            validEdges.push(trimmed);
        }
    });

    // ✅ Step 2: Remove duplicates
    const seen = new Set();
    const duplicate_edges = [];
    const uniqueEdges = [];

    validEdges.forEach(edge => {
        if (seen.has(edge)) {
            if (!duplicate_edges.includes(edge)) {
                duplicate_edges.push(edge);
            }
        } else {
            seen.add(edge);
            uniqueEdges.push(edge);
        }
    });

    // ✅ Step 3: Build graph
    const graph = {};
    const allNodes = new Set();

    uniqueEdges.forEach(edge => {
        const [p, c] = edge.split('->');

        if (!graph[p]) graph[p] = [];
        graph[p].push(c);

        allNodes.add(p);
        allNodes.add(c);
    });

    const visitedGlobal = new Set();
    const hierarchies = [];
    let total_cycles = 0;

    // 🔁 DFS to detect cycle + collect component
    function dfs(node, visited, stack, component) {
        if (stack.has(node)) return true;

        if (visited.has(node)) return false;

        visited.add(node);
        stack.add(node);
        component.add(node);

        for (let child of (graph[node] || [])) {
            if (dfs(child, visited, stack, component)) return true;
        }

        stack.delete(node);
        return false;
    }

    // 🌳 Build nested tree
    function buildTree(node) {
        const obj = {};
        (graph[node] || []).forEach(child => {
            obj[child] = buildTree(child);
        });
        return obj;
    }

    // 📏 Depth
    function getDepth(node) {
        if (!graph[node] || graph[node].length === 0) return 1;
        let max = 0;
        for (let child of graph[node]) {
            max = Math.max(max, getDepth(child));
        }
        return max + 1;
    }

    // ✅ Step 4: Process each connected component
    allNodes.forEach(node => {
        if (visitedGlobal.has(node)) return;

        const visited = new Set();
        const stack = new Set();
        const component = new Set();

        const isCycle = dfs(node, visited, stack, component);

        component.forEach(n => visitedGlobal.add(n));

        if (isCycle) {
            const smallest = [...component].sort()[0];

            hierarchies.push({
                root: smallest,
                tree: {},
                has_cycle: true
            });

            total_cycles++;
        } else {
            // find root (node with no parent inside this component)
            const childSet = new Set();
            component.forEach(n => {
                (graph[n] || []).forEach(c => childSet.add(c));
            });

            const roots = [...component].filter(n => !childSet.has(n));
            const root = roots.sort()[0];

            hierarchies.push({
                root: root,
                tree: { [root]: buildTree(root) },
                depth: getDepth(root)
            });
        }
    });

    // ✅ Summary
    const nonCycle = hierarchies.filter(h => !h.has_cycle);

    let largest_tree_root = null;

    if (nonCycle.length > 0) {
        nonCycle.sort((a, b) => {
            if (b.depth === a.depth) return a.root.localeCompare(b.root);
            return b.depth - a.depth;
        });
        largest_tree_root = nonCycle[0].root;
    }

    const summary = {
        total_trees: nonCycle.length,
        total_cycles: total_cycles,
        largest_tree_root
    };

    // ✅ Final response
    res.json({
        user_id: "sruthigandham_15102005", 
        email_id: "sg0818@srmist.edu.in",
        college_roll_number: "RA2311056010191",
        hierarchies,
        invalid_entries,
        duplicate_edges,
        summary
    });
});

// app.listen(PORT, () => console.log("Server running on port 3000"));
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));