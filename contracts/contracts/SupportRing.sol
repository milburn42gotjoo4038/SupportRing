// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SupportRing {
    struct Request {
        address requester;
        string title;
        string description;
        string category;
        uint256 goal;
        uint256 raised;
        bool closed;
        uint256 createdAt;
    }

    struct Support {
        address supporter;
        uint256 requestId;
        uint256 amount;
        string message;
        uint256 timestamp;
    }

    Request[] public requests;
    Support[] public supports;
    mapping(address => uint256[]) private myRequests;
    mapping(address => uint256[]) private mySupports;

    function ask(string calldata title, string calldata description, string calldata category, uint256 goal) external returns (uint256) {
        require(goal > 0, "Goal required");
        uint256 id = requests.length;
        requests.push(Request(msg.sender, title, description, category, goal, 0, false, block.timestamp));
        myRequests[msg.sender].push(id);
        return id;
    }

    function support(uint256 requestId, string calldata message) external payable {
        Request storage r = requests[requestId];
        require(!r.closed, "Closed");
        require(msg.value > 0, "Amount required");
        r.raised += msg.value;
        uint256 id = supports.length;
        supports.push(Support(msg.sender, requestId, msg.value, message, block.timestamp));
        mySupports[msg.sender].push(id);
        payable(r.requester).transfer(msg.value);
        if (r.raised >= r.goal) r.closed = true;
    }

    function close(uint256 id) external {
        require(requests[id].requester == msg.sender, "Not requester");
        requests[id].closed = true;
    }

    function getRequest(uint256 id) external view returns (Request memory) { return requests[id]; }
    function getMyRequests() external view returns (uint256[] memory) { return myRequests[msg.sender]; }
    function getMySupports() external view returns (uint256[] memory) { return mySupports[msg.sender]; }
    function getRecent(uint256 count) external view returns (Request[] memory) {
        uint256 total = requests.length;
        uint256 n = count > total ? total : count;
        Request[] memory result = new Request[](n);
        for (uint256 i = 0; i < n; i++) result[i] = requests[total - 1 - i];
        return result;
    }
    function totalRequests() external view returns (uint256) { return requests.length; }
}
