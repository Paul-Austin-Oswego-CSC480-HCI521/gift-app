package edu.oswego.csc480.entities;

import jakarta.json.bind.annotation.JsonbTransient;
import jakarta.persistence.*;

@Entity
@Table(name="user_wishlist")
public class UserWishedItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_wishlist_id")
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "user_id")
    @JsonbTransient
    private User user;

    @Column(name = "gift_name")
    private String giftName;

    @Column(name = "value")
    private String value;

    @OneToOne(cascade=CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "status")
    private GiftStatus status;

    @Column(name = "priority")
    private String priority;

    public UserWishedItem() {}

    public Integer getId() { return id; }

    public User getUser() { return user; }

    public String getGiftName() { return giftName; }

    public String getValue() { return value; }

    public void setId(Integer id) { this.id = id; }

    public void setUser(User user) { this.user = user; }

    public void setGiftName(String giftName) { this.giftName = giftName; }

    public void setValue(String value) { this.value = value; }

    public void setStatus(GiftStatus status) {
        this.status = status;
    }

    public GiftStatus getStatus() {
        return status;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }
}
