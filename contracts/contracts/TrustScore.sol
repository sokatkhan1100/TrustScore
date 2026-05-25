// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TrustScore {
    struct Rating {
        address rater;
        address rated;
        uint8 score;
        string comment;
        string category;
        uint256 createdAt;
    }

    Rating[] public ratings;
    mapping(address => uint256[]) private received;
    mapping(address => uint256[]) private given;
    mapping(address => mapping(address => bool)) public hasRated;
    mapping(address => uint256) public totalScore;
    mapping(address => uint256) public ratingCount;

    function rate(address addr, uint8 score, string calldata comment, string calldata category) external returns (uint256) {
        require(addr != msg.sender, "Can't rate yourself");
        require(score >= 1 && score <= 5, "Score 1-5");
        require(!hasRated[msg.sender][addr], "Already rated");
        hasRated[msg.sender][addr] = true;
        uint256 id = ratings.length;
        ratings.push(Rating(msg.sender, addr, score, comment, category, block.timestamp));
        received[addr].push(id);
        given[msg.sender].push(id);
        totalScore[addr] += score;
        ratingCount[addr]++;
        return id;
    }

    function getScore(address addr) external view returns (uint256 avg, uint256 count) {
        count = ratingCount[addr];
        avg = count > 0 ? totalScore[addr] / count : 0;
    }

    function getRating(uint256 id) external view returns (Rating memory) { return ratings[id]; }
    function getReceived(address addr) external view returns (uint256[] memory) { return received[addr]; }
    function totalRatings() external view returns (uint256) { return ratings.length; }
}
